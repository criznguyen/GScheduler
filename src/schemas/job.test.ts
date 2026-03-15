import { describe, it, expect } from 'vitest';
import {
  createJobSchema,
  updateJobSchema,
  listJobsQuerySchema,
  listRunsQuerySchema,
  jobIdParamSchema,
} from './job.js';

describe('createJobSchema', () => {
  it('accepts valid cron job', () => {
    const result = createJobSchema.safeParse({
      name: 'Test',
      schedule: { type: 'cron', expression: '0 */5 * * * *' },
      handler: { type: 'http', url: 'https://example.com/webhook', method: 'POST' },
      enabled: true,
    });
    expect(result.success).toBe(true);
  });

  it('accepts valid interval job', () => {
    const result = createJobSchema.safeParse({
      name: 'Interval',
      schedule: { type: 'interval', intervalSeconds: 300 },
      handler: { type: 'http', url: 'https://example.com/ping', method: 'GET' },
    });
    expect(result.success).toBe(true);
  });

  it('rejects cron without expression', () => {
    const result = createJobSchema.safeParse({
      name: 'Bad',
      schedule: { type: 'cron' },
      handler: { type: 'http', url: 'https://x.com', method: 'GET' },
    });
    expect(result.success).toBe(false);
  });

  it('rejects interval without intervalSeconds', () => {
    const result = createJobSchema.safeParse({
      name: 'Bad',
      schedule: { type: 'interval' },
      handler: { type: 'http', url: 'https://x.com', method: 'GET' },
    });
    expect(result.success).toBe(false);
  });

  it('rejects invalid URL', () => {
    const result = createJobSchema.safeParse({
      name: 'Bad',
      schedule: { type: 'interval', intervalSeconds: 60 },
      handler: { type: 'http', url: 'not-a-url', method: 'POST' },
    });
    expect(result.success).toBe(false);
  });

  it('defaults overlapPolicy to skip and enabled to true', () => {
    const result = createJobSchema.safeParse({
      name: 'Def',
      schedule: { type: 'interval', intervalSeconds: 60 },
      handler: { type: 'http', url: 'https://x.com', method: 'GET' },
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.overlapPolicy).toBe('skip');
      expect(result.data.enabled).toBe(true);
    }
  });
});

describe('updateJobSchema', () => {
  it('accepts partial body', () => {
    const result = updateJobSchema.safeParse({ enabled: false });
    expect(result.success).toBe(true);
  });
});

describe('listJobsQuerySchema', () => {
  it('parses enabled string to boolean', () => {
    expect(listJobsQuerySchema.parse({ enabled: 'true' }).enabled).toBe(true);
    expect(listJobsQuerySchema.parse({ enabled: 'false' }).enabled).toBe(false);
  });
  it('defaults page and limit', () => {
    const r = listJobsQuerySchema.parse({});
    expect(r.page).toBe(1);
    expect(r.limit).toBe(20);
  });
});

describe('listRunsQuerySchema', () => {
  it('accepts status filter', () => {
    const r = listRunsQuerySchema.parse({ status: 'failed' });
    expect(r.status).toBe('failed');
  });
});

describe('jobIdParamSchema', () => {
  it('accepts valid uuid', () => {
    const r = jobIdParamSchema.safeParse({ id: '550e8400-e29b-41d4-a716-446655440000' });
    expect(r.success).toBe(true);
  });
  it('rejects invalid id', () => {
    const r = jobIdParamSchema.safeParse({ id: 'not-uuid' });
    expect(r.success).toBe(false);
  });
});
