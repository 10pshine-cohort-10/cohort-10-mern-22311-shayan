const { expect } = require('chai');
const sinon = require('sinon');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const pool = require('../src/config/db');
const { bearer } = require('./helpers');

describe('Auth API', () => {
  let query;
  let hash;

  before(async () => {
    hash = await bcrypt.hash('secret-123', 4);
  });
  beforeEach(() => {
    query = sinon.stub(pool, 'query');
  });
  afterEach(() => sinon.restore());

  describe('POST /api/auth/register', () => {
    const valid = { name: 'Sara', email: 'Sara@Test.com', password: 'secret-123' };

    it('creates a user, hashes the password and returns a token', async () => {
      query.resolves([{ insertId: 5 }]);

      const res = await request(app).post('/api/auth/register').send(valid);

      expect(res.status).to.equal(201);
      expect(res.body.user).to.deep.equal({ id: 5, name: 'Sara', email: 'sara@test.com' });
      expect(jwt.verify(res.body.token, process.env.JWT_SECRET).id).to.equal(5);
      const savedPassword = query.firstCall.args[1][2];
      expect(savedPassword).to.not.equal('secret-123');
      expect(await bcrypt.compare('secret-123', savedPassword)).to.equal(true);
    });

    it('returns 409 when the email is taken', async () => {
      query.rejects(Object.assign(new Error('Duplicate entry'), { code: 'ER_DUP_ENTRY' }));
      const res = await request(app).post('/api/auth/register').send(valid);
      expect(res.status).to.equal(409);
      expect(res.body.message).to.equal('Email already registered');
    });

    const invalid = [
      ['no name', { name: ' ' }, 'Name is required'],
      ['a name that is too long', { name: 'a'.repeat(101) }, 'Name must be at most 100 characters'],
      ['a bad email', { email: 'sara@test' }, 'Email is not valid'],
      [
        'an email that gets too long in lowercase',
        { email: `${'İ'.repeat(50)}@${'a'.repeat(50)}.com` },
        'Email must be at most 150 characters',
      ],
      ['an email that is not text', { email: { a: 1 } }, 'Email is required'],
      ['a short password', { password: 'short' }, 'Password must be at least 8 characters'],
      ['a password that is too long', { password: 'a'.repeat(73) }, 'Password is too long'],
    ];
    invalid.forEach(([name, change, message]) => {
      it(`returns 400 for ${name}`, async () => {
        const res = await request(app)
          .post('/api/auth/register')
          .send({ ...valid, ...change });
        expect(res.status).to.equal(400);
        expect(res.body.message).to.equal(message);
        expect(query.called).to.equal(false);
      });
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in and never returns the password', async () => {
      query.resolves([[{ id: 1, name: 'Sara', email: 'sara@test.com', password: hash }]]);
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'sara@test.com', password: 'secret-123' });
      expect(res.status).to.equal(200);
      expect(res.body.token).to.be.a('string');
      expect(res.body.user).to.not.have.property('password');
    });

    it('gives the same answer for a wrong password and an unknown email', async () => {
      query.onFirstCall().resolves([[{ id: 1, password: hash }]]);
      query.onSecondCall().resolves([[]]);
      const body = { email: 'sara@test.com', password: 'wrong-password' };

      const wrongPassword = await request(app).post('/api/auth/login').send(body);
      const unknownEmail = await request(app).post('/api/auth/login').send(body);

      expect(wrongPassword.status).to.equal(401);
      expect(unknownEmail.status).to.equal(401);
      expect(wrongPassword.body).to.deep.equal(unknownEmail.body);
    });

    it('returns 400 when fields are missing', async () => {
      const noBody = await request(app).post('/api/auth/login');
      const noPassword = await request(app).post('/api/auth/login').send({ email: 'a@b.com' });
      expect(noBody.status).to.equal(400);
      expect(noPassword.body.message).to.equal('Password is required');
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns the logged-in user', async () => {
      query.resolves([[{ id: 1, name: 'Sara' }]]);
      const res = await request(app).get('/api/auth/me').set('Authorization', bearer());
      expect(res.body.user.name).to.equal('Sara');
    });

    it('returns 404 when the account no longer exists', async () => {
      query.resolves([[]]);
      const res = await request(app).get('/api/auth/me').set('Authorization', bearer());
      expect(res.status).to.equal(404);
    });

    it('rejects a missing, fake or expired token', async () => {
      const expired = jwt.sign({ id: 1 }, process.env.JWT_SECRET, { expiresIn: -10 });
      const missing = await request(app).get('/api/auth/me');
      const fake = await request(app).get('/api/auth/me').set('Authorization', 'Bearer abc');
      const old = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`);
      expect([missing.status, fake.status, old.status]).to.deep.equal([401, 401, 401]);
    });
  });

  describe('Profile', () => {
    it('updates the name', async () => {
      query.resolves([{ affectedRows: 1 }]);
      const res = await request(app)
        .put('/api/auth/profile')
        .set('Authorization', bearer())
        .send({ name: '  Sara Khan ' });
      expect(res.body.user.name).to.equal('Sara Khan');
      expect(query.firstCall.args[1]).to.deep.equal(['Sara Khan', 1]);
    });

    const changePassword = (body) =>
      request(app).put('/api/auth/password').set('Authorization', bearer()).send(body);

    it('does not overwrite a password that another request just changed', async () => {
      query.onFirstCall().resolves([[{ password: hash }]]);
      query.onSecondCall().resolves([{ affectedRows: 0 }]);
      const res = await changePassword({
        currentPassword: 'secret-123',
        newPassword: 'new-secret-123',
      });
      expect(res.status).to.equal(409);
      expect(query.secondCall.args[1].slice(1)).to.deep.equal([1, hash]);
    });

    it('stops password guesses after 10 wrong tries, for that account only', async () => {
      query.resolves([[{ password: hash }]]);
      const guess = (userId) =>
        request(app)
          .put('/api/auth/password')
          .set('Authorization', bearer(userId))
          .send({ currentPassword: 'wrong-password', newPassword: 'new-secret-123' });

      for (let i = 0; i < 10; i += 1) expect((await guess(50)).status).to.equal(400);

      expect((await guess(50)).status).to.equal(429);
      expect((await guess(51)).status).to.equal(400);
    });

    it('changes the password', async () => {
      query.onFirstCall().resolves([[{ password: hash }]]);
      query.onSecondCall().resolves([{ affectedRows: 1 }]);
      const res = await changePassword({
        currentPassword: 'secret-123',
        newPassword: 'new-secret-123',
      });
      expect(res.status).to.equal(200);
      expect(await bcrypt.compare('new-secret-123', query.secondCall.args[1][0])).to.equal(true);
    });

    it('refuses a wrong or missing current password', async () => {
      query.resolves([[{ password: hash }]]);
      const wrong = await changePassword({
        currentPassword: 'nope',
        newPassword: 'new-secret-123',
      });
      const missing = await changePassword({ newPassword: 'new-secret-123' });
      expect(wrong.body.message).to.equal('Current password is incorrect');
      expect(missing.body.message).to.equal('Current password is required');
      expect(query.callCount).to.equal(1);
    });

    it('returns 404 when the account no longer exists', async () => {
      query.resolves([[]]);
      const res = await changePassword({
        currentPassword: 'secret-123',
        newPassword: 'new-secret-123',
      });
      expect(res.status).to.equal(404);
    });
  });
});
