const http = require('node:http');
const { once } = require('node:events');
const { setTimeout: wait } = require('node:timers/promises');
const { expect } = require('chai');
const sinon = require('sinon');
const request = require('supertest');
const { io: openSocket } = require('socket.io-client');
const app = require('../src/app');
const pool = require('../src/config/db');
const { startSocket } = require('../src/config/socket');
const { bearer } = require('./helpers');

describe('Live updates', () => {
  let server;
  let io;
  let url;
  let sockets;

  before(async () => {
    server = http.createServer(app);
    io = startSocket(server);
    server.listen(0); // any free port
    await once(server, 'listening');
    url = `http://localhost:${server.address().port}`;
  });
  after(() => io.close());

  beforeEach(() => {
    sockets = [];
    sinon.stub(pool, 'query').resolves([{ affectedRows: 1 }]);
  });
  afterEach(() => {
    sockets.forEach((socket) => socket.disconnect());
    sinon.restore();
  });

  function connect(token) {
    const socket = openSocket(url, { auth: { token }, forceNew: true, reconnection: false });
    sockets.push(socket);
    return new Promise((resolve, reject) => {
      socket.on('connect', () => resolve(socket));
      socket.on('connect_error', reject);
    });
  }
  const connectUser = (id) => connect(bearer(id).replace('Bearer ', ''));

  it('tells only the other tabs of the same user', async () => {
    const [sender, otherTab, stranger] = await Promise.all([
      connectUser(1),
      connectUser(1),
      connectUser(2),
    ]);
    const received = [];
    sender.on('todos:changed', () => received.push('sender'));
    stranger.on('todos:changed', () => received.push('stranger'));
    const arrived = once(otherTab, 'todos:changed');

    await request(url)
      .patch('/api/todos/4')
      .set('Authorization', bearer(1))
      .set('X-Socket-Id', sender.id)
      .send({ done: true });

    await arrived;
    await wait(50);
    expect(received).to.deep.equal([]);
  });

  it('ignores a sender id that is not a tab of the user', async () => {
    const [tab, stranger] = await Promise.all([connectUser(1), connectUser(2)]);

    for (const senderId of ['user:1', stranger.id]) {
      const arrived = once(tab, 'todos:changed', { signal: AbortSignal.timeout(1000) });
      await request(url)
        .patch('/api/todos/4')
        .set('Authorization', bearer(1))
        .set('X-Socket-Id', senderId)
        .send({ done: true });
      await arrived;
    }
  });

  it('stays quiet when a change fails', async () => {
    const socket = await connectUser(1);
    let calls = 0;
    socket.on('notes:changed', () => {
      calls += 1;
    });

    const res = await request(url).post('/api/notes').set('Authorization', bearer(1)).send({});

    await wait(50);
    expect(res.status).to.equal(400);
    expect(calls).to.equal(0);
  });

  it('closes the connection when the token expires', async () => {
    const socket = await connect(bearer(1, '2s').replace('Bearer ', ''));
    const [reason] = await once(socket, 'disconnect', { signal: AbortSignal.timeout(3000) });
    expect(reason).to.equal('io server disconnect');
  }).timeout(4000);

  it('refuses a connection without a valid token', async () => {
    const error = await connect('fake').catch((err) => err);
    expect(error.message).to.equal('Not authorized');
  });
});
