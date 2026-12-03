const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');

test('GET / returns server information', async () => {
  const response = await request(app).get('/');
  assert.equal(response.status, 200);
  assert.ok(response.body.message);
});

test('GET /notes requires a token', async () => {
  const response = await request(app).get('/notes');
  assert.equal(response.status, 401);
});

test('POST /auth/login rejects non-string credentials', async () => {
  const response = await request(app).post('/auth/login').send({
    email: { invalid: true },
    password: 'test-password'
  });
  assert.equal(response.status, 401);
});

test('GET / includes the Helmet content-type header', async () => {
  const response = await request(app).get('/');
  assert.equal(response.headers['x-content-type-options'], 'nosniff');
});
