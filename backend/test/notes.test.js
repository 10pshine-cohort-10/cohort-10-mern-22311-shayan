const { expect } = require('chai');
const sinon = require('sinon');
const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');
const { bearer } = require('./helpers');

const row = { id: 7, title: 'Shopping', content: '<p>Milk</p>', is_pinned: 0 };
const note = { ...row, is_pinned: false }; // what the API sends back

describe('Notes API', () => {
  let query;
  const send = (method, path) => request(app)[method](path).set('Authorization', bearer(1));

  beforeEach(() => {
    query = sinon.stub(pool, 'query');
  });
  afterEach(() => sinon.restore());

  it('needs a login', async () => {
    const res = await request(app).get('/api/notes');
    expect(res.status).to.equal(401);
    expect(query.called).to.equal(false);
  });

  it('lists the notes of the logged-in user, page by page', async () => {
    query.onFirstCall().resolves([[{ total: 13 }]]);
    query.onSecondCall().resolves([[row]]);

    const res = await send('get', '/api/notes?page=2');

    expect(res.body).to.deep.equal({ notes: [note], total: 13, page: 2, totalPages: 2 });
    expect(query.secondCall.args[1]).to.deep.equal([1, 12, 12]);
  });

  it('uses page 1 when the page is not valid', async () => {
    query.onFirstCall().resolves([[{ total: 0 }]]);
    query.onSecondCall().resolves([[]]);
    const res = await send('get', '/api/notes?page=-4');
    expect(res.body).to.deep.equal({ notes: [], total: 0, page: 1, totalPages: 1 });
  });

  it('escapes wildcards and HTML characters in the search text', async () => {
    query.onFirstCall().resolves([[{ total: 0 }]]);
    query.onSecondCall().resolves([[]]);
    await send('get', '/api/notes').query({ search: '50% & up' });
    expect(query.firstCall.args[1]).to.deep.equal([1, '%50\\% & up%', '%50\\% &amp; up%']);
  });

  it('filters by view and category', async () => {
    query.onFirstCall().resolves([[{ total: 0 }]]);
    query.onSecondCall().resolves([[]]);
    await send('get', '/api/notes').query({ view: 'trash', category: 'Work' });
    expect(query.firstCall.args[0]).to.include('deleted_at IS NOT NULL AND category = ?');
    expect(query.firstCall.args[1]).to.deep.equal([1, 'Work']);
  });

  it('hides the trash when the view is unknown', async () => {
    query.onFirstCall().resolves([[{ total: 0 }]]);
    query.onSecondCall().resolves([[]]);
    await send('get', '/api/notes?view=constructor');
    expect(query.firstCall.args[0]).to.include('deleted_at IS NULL');
  });

  it('returns the dashboard numbers', async () => {
    const categories = [{ name: 'Work', count: 2 }];
    const week = [{ day: '2026-12-24', count: 3 }];
    query.onCall(0).resolves([[{ total: 3, pinned: '1' }]]);
    query.onCall(1).resolves([categories]);
    query.onCall(2).resolves([week]);
    const res = await send('get', '/api/notes/stats');
    expect(res.body).to.deep.equal({ total: 3, pinned: 1, categories, week });
  });

  it('returns one note', async () => {
    query.resolves([[row]]);
    const res = await send('get', '/api/notes/7');
    expect(res.body.note).to.deep.equal(note);
    expect(query.firstCall.args[1]).to.deep.equal([7, 1]);
  });

  it('returns 404 for an unknown note, or one that belongs to someone else', async () => {
    query.resolves([[]]);
    expect((await send('get', '/api/notes/99')).status).to.equal(404);
  });

  it('returns 404 for an id that is not a number', async () => {
    expect((await send('get', '/api/notes/abc')).status).to.equal(404);
    expect(query.called).to.equal(false);
  });

  it('creates a note and removes unsafe HTML', async () => {
    query.onFirstCall().resolves([{ insertId: 7 }]);
    query.onSecondCall().resolves([[row]]);

    const res = await send('post', '/api/notes').send({
      title: ' Shopping ',
      content: '<p onclick="x()">Milk</p><script>alert(1)</script><a href="javascript:x()">a</a>',
    });

    expect(res.status).to.equal(201);
    expect(query.firstCall.args[1]).to.deep.equal([
      1,
      'Shopping',
      '<p>Milk</p><a>a</a>',
      'lilac',
      '',
    ]);
  });

  it('keeps ticked checklist items', async () => {
    query.onFirstCall().resolves([{ insertId: 7 }]);
    query.onSecondCall().resolves([[row]]);
    const content =
      '<ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Milk</p></li></ul>';
    await send('post', '/api/notes').send({ title: 'List', content });
    expect(query.firstCall.args[1][2]).to.equal(content);
  });

  it('returns 400 for values that are not valid', async () => {
    const noTitle = await send('post', '/api/notes').send({ content: 'x' });
    const badContent = await send('post', '/api/notes').send({ title: 'x', content: 5 });
    const badColor = await send('post', '/api/notes').send({ title: 'x', color: 'red;' });
    const badCategory = await send('post', '/api/notes').send({
      title: 'x',
      category: 'a'.repeat(41),
    });
    expect(noTitle.body.message).to.equal('Title is required');
    expect(badContent.body.message).to.equal('Content must be text');
    expect(badColor.body.message).to.equal('Color is not valid');
    expect(badCategory.status).to.equal(400);
  });

  it('updates a note', async () => {
    query.onFirstCall().resolves([{ affectedRows: 1 }]);
    query.onSecondCall().resolves([[row]]);
    const res = await send('put', '/api/notes/7').send({
      title: 'Shopping',
      content: '<p>Milk</p>',
      color: 'sun',
      category: ' Home ',
    });
    expect(res.status).to.equal(200);
    expect(query.firstCall.args[1]).to.deep.equal(['Shopping', '<p>Milk</p>', 'sun', 'Home', 7, 1]);
  });

  it('pins a note', async () => {
    query.onFirstCall().resolves([{ affectedRows: 1 }]);
    query.onSecondCall().resolves([[{ ...row, is_pinned: 1 }]]);
    const res = await send('patch', '/api/notes/7/pin').send({ pinned: true });
    expect(res.body.note.is_pinned).to.equal(true);
  });

  it('needs true or false to pin', async () => {
    const res = await send('patch', '/api/notes/7/pin').send({ pinned: 'yes' });
    expect(res.status).to.equal(400);
  });

  it('remembers the place on the board', async () => {
    query.resolves([{ affectedRows: 1 }]);
    const res = await send('patch', '/api/notes/7/position').send({ x: 12.5, y: 40 });
    expect(res.status).to.equal(204);
    expect(query.firstCall.args[1]).to.deep.equal([12.5, 40, 7, 1]);
  });

  it('refuses a place outside the board', async () => {
    const outside = await send('patch', '/api/notes/7/position').send({ x: 101, y: 0 });
    const missing = await send('patch', '/api/notes/7/position').send({ x: 5 });
    expect([outside.status, missing.status]).to.deep.equal([400, 400]);
    expect(query.called).to.equal(false);
  });

  it('tidies the board of the logged-in user only', async () => {
    query.resolves([{ affectedRows: 3 }]);
    const res = await send('post', '/api/notes/tidy');
    expect(res.status).to.equal(204);
    expect(query.firstCall.args[0]).to.match(/board_x = NULL.*WHERE user_id = \?$/);
    expect(query.firstCall.args[1]).to.deep.equal([1]);
  });

  it('moves a note to the trash without deleting the row', async () => {
    query.resolves([{ affectedRows: 1 }]);
    const res = await send('delete', '/api/notes/7');
    expect(res.status).to.equal(204);
    expect(query.firstCall.args[0]).to.match(/^UPDATE notes SET deleted_at = NOW\(\)/);
    expect(query.firstCall.args[1]).to.deep.equal([7, 1]);
  });

  it('restores a note', async () => {
    query.onFirstCall().resolves([{ affectedRows: 1 }]);
    query.onSecondCall().resolves([[row]]);
    const res = await send('post', '/api/notes/7/restore');
    expect(res.body.note).to.deep.equal(note);
  });

  it('deletes forever only from the trash', async () => {
    query.resolves([{ affectedRows: 1 }]);
    const res = await send('delete', '/api/notes/7/forever');
    expect(res.status).to.equal(204);
    expect(query.firstCall.args[0]).to.include('deleted_at IS NOT NULL');
  });

  it('returns 404 when there is nothing to change', async () => {
    query.resolves([{ affectedRows: 0 }]);
    const responses = await Promise.all([
      send('put', '/api/notes/7').send({ title: 'x' }),
      send('delete', '/api/notes/7'),
      send('delete', '/api/notes/7/forever'),
    ]);
    expect(responses.map((res) => res.status)).to.deep.equal([404, 404, 404]);
  });
});
