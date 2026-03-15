import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import Fastify from 'fastify';
import jobsRoutes from './jobs.js';

const mockQuery = vi.fn();
vi.mock('../db.js', () => ({
  getPool: vi.fn(() => ({ query: mockQuery })),
}));

describe('jobs routes', () => {
  let app: Awaited<ReturnType<typeof Fastify>>;

  beforeEach(async () => {
    vi.clearAllMocks();
    app = Fastify();
    await app.register(jobsRoutes, { prefix: '/api/v1/jobs' });
  });

  afterEach(async () => {
    await app.close();
  });

  it('POST / creates job and returns 201', async () => {
    const created = {
      id: 'id-1',
      name: 'Test',
      schedule_type: 'cron',
      schedule_expression: '0 * * * *',
      interval_seconds: null,
      handler_type: 'http',
      handler_config: { url: 'https://x.com', method: 'POST' },
      overlap_policy: 'skip',
      retry_max_attempts: 0,
      retry_backoff_type: 'exponential',
      retry_initial_delay_seconds: 60,
      enabled: true,
      created_at: new Date(),
      updated_at: new Date(),
    };
    mockQuery.mockResolvedValueOnce({ rows: [created] });
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/jobs',
      payload: {
        name: 'Test',
        schedule: { type: 'cron', expression: '0 * * * *' },
        handler: { type: 'http', url: 'https://x.com', method: 'POST' },
        enabled: true,
      },
    });
    expect(res.statusCode).toBe(201);
    const body = JSON.parse(res.body);
    expect(body.id).toBe('id-1');
    expect(body.name).toBe('Test');
  });

  it('POST / returns 400 on validation error', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/jobs',
      payload: {
        name: 'Test',
        schedule: { type: 'cron' },
        handler: { type: 'http', url: 'https://x.com', method: 'POST' },
      },
    });
    expect(res.statusCode).toBe(400);
  });

  it('GET /:id returns 404 when not found', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/jobs/550e8400-e29b-41d4-a716-446655440000',
    });
    expect(res.statusCode).toBe(404);
  });

  it('GET / returns list with pagination', async () => {
    mockQuery
      .mockResolvedValueOnce({ rows: [{ count: '0' }] })
      .mockResolvedValueOnce({ rows: [] });
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/jobs?page=1&limit=10',
    });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.items).toEqual([]);
    expect(body.total).toBe(0);
    expect(body.page).toBe(1);
    expect(body.limit).toBe(10);
  });

  it('DELETE /:id returns 204 when deleted', async () => {
    mockQuery.mockResolvedValueOnce({ rowCount: 1 });
    const res = await app.inject({
      method: 'DELETE',
      url: '/api/v1/jobs/550e8400-e29b-41d4-a716-446655440000',
    });
    expect(res.statusCode).toBe(204);
  });

  it('GET /:id/runs returns 404 when job not found', async () => {
    mockQuery.mockResolvedValueOnce({ rows: [] });
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/jobs/550e8400-e29b-41d4-a716-446655440000/runs',
    });
    expect(res.statusCode).toBe(404);
  });
});
