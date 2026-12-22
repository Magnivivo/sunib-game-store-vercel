import { TestServerHelper } from './helpers/test-server.helper.js';

describe('Health & Base Routes', () => {
  const helper = new TestServerHelper();

  beforeAll(async () => {
    await helper.start();
  });

  afterAll(async () => {
    await helper.stop();
  });

  beforeEach(() => {
    helper.db.seed();
  });

  it('GET / returns API welcome response', async () => {
    const res = await helper.request('/');
    expect(res.status).toBe(200);
    expect(res.json.success).toBe(true);
    expect(res.json.data).toEqual({ health: '/api/health' });
  });

  it('GET /api/health returns 200 OK when database is connected', async () => {
    const res = await helper.request('/api/health');
    expect(res.status).toBe(200);
    expect(res.json.success).toBe(true);
    expect(res.json.data).toMatchObject({
      status: 'ok',
      database: 'connected',
    });
  });

  it('GET /api/health returns 503 when database connection is unavailable', async () => {
    helper.db.isDatabaseHealthy = false;
    const res = await helper.request('/api/health');
    expect(res.status).toBe(503);
    expect(res.json.success).toBe(false);
    expect(res.json.data).toMatchObject({
      status: 'degraded',
      database: 'disconnected',
    });
  });

  it('returns 404 JSON envelope for unknown routes', async () => {
    const res = await helper.request('/api/non-existent-route');
    expect(res.status).toBe(404);
    expect(res.json.success).toBe(false);
  });
});
