import { describe, it, expect } from 'vitest';
import { jobRecordToResponse, jobRunRecordToResponse } from './types.js';

describe('jobRecordToResponse', () => {
  it('maps cron job to API shape', () => {
    const row = {
      id: 'id-1',
      name: 'Cron',
      schedule_type: 'cron' as const,
      schedule_expression: '0 * * * *',
      interval_seconds: null,
      handler_type: 'http',
      handler_config: { url: 'https://x.com', method: 'POST' },
      overlap_policy: 'skip' as const,
      retry_max_attempts: 3,
      retry_backoff_type: 'exponential' as const,
      retry_initial_delay_seconds: 60,
      enabled: true,
      created_at: new Date('2025-01-01T00:00:00Z'),
      updated_at: new Date('2025-01-01T00:00:00Z'),
    };
    const out = jobRecordToResponse(row);
    expect(out.id).toBe('id-1');
    expect(out.schedule).toEqual({ type: 'cron', expression: '0 * * * *' });
    expect(out.handler).toEqual({ type: 'http', url: 'https://x.com', method: 'POST' });
    expect(out.createdAt).toBe('2025-01-01T00:00:00.000Z');
  });

  it('maps interval job to API shape', () => {
    const row = {
      id: 'id-2',
      name: 'Int',
      schedule_type: 'interval' as const,
      schedule_expression: null,
      interval_seconds: 300,
      handler_type: 'http',
      handler_config: { url: 'https://y.com', method: 'GET' },
      overlap_policy: 'parallel' as const,
      retry_max_attempts: 0,
      retry_backoff_type: 'fixed' as const,
      retry_initial_delay_seconds: 30,
      enabled: false,
      created_at: new Date(),
      updated_at: new Date(),
    };
    const out = jobRecordToResponse(row);
    expect(out.schedule).toEqual({ type: 'interval', intervalSeconds: 300 });
  });
});

describe('jobRunRecordToResponse', () => {
  it('maps run to API shape', () => {
    const row = {
      id: 'run-1',
      job_id: 'job-1',
      started_at: new Date('2025-01-01T10:00:00Z'),
      finished_at: new Date('2025-01-01T10:01:00Z'),
      status: 'success' as const,
      error_message: null,
      attempt: 1,
    };
    const out = jobRunRecordToResponse(row);
    expect(out.runId).toBe('run-1');
    expect(out.jobId).toBe('job-1');
    expect(out.startedAt).toBe('2025-01-01T10:00:00.000Z');
    expect(out.finishedAt).toBe('2025-01-01T10:01:00.000Z');
    expect(out.status).toBe('success');
    expect(out.attempt).toBe(1);
  });
});
