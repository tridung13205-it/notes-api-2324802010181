const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');
const { createApp } = require('../src/app');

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

test('GET /health reports a degraded database with 503', async () => {
  const response = await request(app).get('/health');
  assert.equal(response.status, 503);
  assert.equal(response.body.status, 'degraded');
  assert.equal(response.body.db, 'down');
  assert.equal(response.body.version, 'local');
  assert.equal(typeof response.body.uptimeSec, 'number');
});

test('GET /metrics is disabled by default', async () => {
  const response = await request(app).get('/metrics');
  assert.equal(response.status, 404);
});

test('GET /metrics exposes Prometheus metrics when enabled', async () => {
  const previous = process.env.ENABLE_METRICS;
  process.env.ENABLE_METRICS = 'true';
  const metricsApp = createApp();

  try {
    await request(metricsApp).get('/');
    const response = await request(metricsApp).get('/metrics');
    assert.equal(response.status, 200);
    assert.match(response.headers['content-type'], /text\/plain/);
    assert.match(response.text, /http_request_duration_seconds_count/);
  } finally {
    if (previous === undefined) delete process.env.ENABLE_METRICS;
    else process.env.ENABLE_METRICS = previous;
  }
});
