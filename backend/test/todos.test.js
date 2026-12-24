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

  // A fake connection for the transaction that adds a to-do
  function fakeConnection(count) {
    const connection = {
      beginTransaction: sinon.stub().resolves(),
      commit: sinon.stub().resolves(),
      rollback: sinon.stub().resolves(),
      release: sinon.stub(),
      query: sinon.stub(),
    };
    connection.query.onCall(0).resolves([[{ id: 1 }]]);
    connection.query.onCall(1).resolves([[{ count }]]);
    connection.query.onCall(2).resolves([{ insertId: 4 }]);
    sinon.stub(pool, 'getConnection').resolves(connection);
    return connection;
  }

  it('adds a to-do', async () => {
    const connection = fakeConnection(99);
    const res = await send('post', '/api/todos').send({ text: ' Buy milk ' });
    expect(res.status).to.equal(201);
    expect(res.body.todo).to.deep.equal({ id: 4, text: 'Buy milk', is_done: false });
    expect(connection.query.firstCall.args[0]).to.include('FOR UPDATE');
    expect(connection.commit.calledOnce).to.equal(true);
    expect(connection.release.calledOnce).to.equal(true);
  });

  it('refuses an empty to-do, or more than 100', async () => {
    const connection = fakeConnection(100);
    const empty = await send('post', '/api/todos').send({ text: ' ' });
    const tooMany = await send('post', '/api/todos').send({ text: 'One more' });
    expect(empty.body.message).to.equal('To-do is required');
    expect(tooMany.status).to.equal(400);
    expect(connection.query.callCount).to.equal(2); // nothing was inserted
    expect(connection.rollback.calledOnce).to.equal(true);
    expect(connection.release.calledOnce).to.equal(true);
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
