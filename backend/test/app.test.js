const { expect } = require('chai');
const sinon = require('sinon');
const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/config/db');
const { bearer } = require('./helpers');

describe('App and error handling', () => {
  afterEach(() => sinon.restore());

  it('answers the health check', async () => {
    const res = await request(app).get('/api/health');
    expect(res.body).to.deep.equal({ status: 'ok' });
  });

  it('returns 404 as JSON for an unknown route', async () => {
    const res = await request(app).get('/api/nothing');
    expect(res.status).to.equal(404);
    expect(res.body).to.deep.equal({ success: false, message: 'Route not found' });
  });

  it('returns 400 for broken JSON', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');
    expect(res.status).to.equal(400);
    expect(res.body.success).to.equal(false);
  });

  it('hides internal details when something unexpected fails', async () => {
    sinon.stub(pool, 'query').rejects(new Error('ECONNREFUSED 127.0.0.1:3306'));
    const res = await request(app).get('/api/auth/me').set('Authorization', bearer());
    expect(res.status).to.equal(500);
    expect(res.body.message).to.equal('Internal server error');
  });
});
