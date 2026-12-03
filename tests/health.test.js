process.env.NODE_ENV = 'test';

const request = require('supertest');
const app = require('../src/index');

describe('GET /', () => {
  test('returns the API name and version', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ name: 'Taskr API', version: '1.0.0', docs: '/health' });
  });
});

describe('GET /health', () => {
  test('reports that the service is up with a timestamp', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(new Date(res.body.timestamp).toISOString()).toBe(res.body.timestamp);
  });
});

describe('unknown routes', () => {
  test('returns 404 for a path that does not exist', async () => {
    const res = await request(app).get('/nope');
    expect(res.status).toBe(404);
  });

  test('returns 404 for an unsupported method on a known path', async () => {
    const res = await request(app).delete('/health');
    expect(res.status).toBe(404);
  });
});
