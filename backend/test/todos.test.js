const { expect } = require('chai');
const sinon = require('sinon');
const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');
const { bearer } = require('./helpers');

describe('To-dos API', () => {
  let query;
  const send = (method, path) => request(app)[method](path).set('Authorization', bearer(1));

  beforeEach(() => {
    query = sinon.stub(pool, 'query');
  });
  afterEach(() => sinon.restore());

  it('needs a login', async () => {
    expect((await request(app).get('/api/todos')).status).to.equal(401);
  });

  it('lists to-dos', async () => {
    query.resolves([[{ id: 1, text: 'Buy milk', is_done: 1 }]]);
    const res = await send('get', '/api/todos');
    expect(res.body.todos).to.deep.equal([{ id: 1, text: 'Buy milk', is_done: true }]);
  });

  it('adds a to-do', async () => {
    query.onFirstCall().resolves([[{ count: 0 }]]);
    query.onSecondCall().resolves([{ insertId: 4 }]);
    const res = await send('post', '/api/todos').send({ text: ' Buy milk ' });
    expect(res.status).to.equal(201);
    expect(res.body.todo).to.deep.equal({ id: 4, text: 'Buy milk', is_done: false });
  });

  it('refuses an empty to-do, or more than 100', async () => {
    query.resolves([[{ count: 100 }]]);
    const empty = await send('post', '/api/todos').send({ text: ' ' });
    const tooMany = await send('post', '/api/todos').send({ text: 'One more' });
    expect(empty.body.message).to.equal('To-do is required');
    expect(tooMany.status).to.equal(400);
  });

  it('ticks and deletes a to-do of the logged-in user', async () => {
    query.resolves([{ affectedRows: 1 }]);
    const tick = await send('patch', '/api/todos/4').send({ done: true });
    const remove = await send('delete', '/api/todos/4');
    expect(tick.body).to.deep.equal({ id: 4, is_done: true });
    expect(remove.status).to.equal(204);
    expect(query.firstCall.args[1]).to.deep.equal([true, 4, 1]);
    expect(query.secondCall.args[1]).to.deep.equal([4, 1]);
  });

  it('returns 404 for an unknown to-do', async () => {
    query.resolves([{ affectedRows: 0 }]);
    const tick = await send('patch', '/api/todos/4').send({ done: true });
    const remove = await send('delete', '/api/todos/4');
    expect([tick.status, remove.status]).to.deep.equal([404, 404]);
  });
});
