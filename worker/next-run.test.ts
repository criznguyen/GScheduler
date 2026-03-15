import { describe, it, expect } from 'vitest';
import { getNextRunAt, isDue } from './next-run.js';
import type { JobRecord } from '../src/types.js';
import type { JobRunRecord } from '../src/types.js';

const baseJob = (overrides: Partial<JobRecord> = {}): JobRecord =>
  ({
    id: 'j1',
    name: 'Test',
    schedule_type: 'cron',
    schedule_expression: '0 * * * *', // every hour
    interval_seconds: null,
    handler_type: 'http',
    handler_config: { url: 'https://x.com', method: 'GET' },
    overlap_policy: 'skip',
    retry_max_attempts: 0,
    retry_backoff_type: 'exponential',
    retry_initial_delay_seconds: 60,
    enabled: true,
    created_at: new Date('2025-01-15T10:00:00Z'),
    updated_at: new Date('2025-01-15T10:00:00Z'),
    ...overrides,
  }) as JobRecord;

describe('getNextRunAt', () => {
  it('cron: returns next occurrence after fromDate', () => {
    // cron-parser 5-field: minute hour day month dow. "0 12 * * *" = 12:00 daily
    const job = baseJob({ schedule_type: 'cron', schedule_expression: '0 12 * * *' });
    const from = new Date('2025-01-15T10:00:00Z');
    const next = getNextRunAt(job, null, from);
    expect(next.getTime()).toBeGreaterThanOrEqual(from.getTime());
    expect(next.getUTCDate()).toBe(15);
    // Next run same day at 12:00 UTC
    expect(next.getUTCHours()).toBe(12);
    expect(next.getUTCMinutes()).toBe(0);
  });

  it('interval: no last run uses created_at', () => {
    const job = baseJob({
      schedule_type: 'interval',
      schedule_expression: null,
      interval_seconds: 300,
      created_at: new Date('2025-01-15T10:00:00Z'),
    });
    const next = getNextRunAt(job, null, new Date('2025-01-15T10:00:00Z'));
    expect(next.getTime()).toBe(new Date('2025-01-15T10:05:00Z').getTime());
  });

  it('interval: with last run uses started_at + interval', () => {
    const job = baseJob({
      schedule_type: 'interval',
      schedule_expression: null,
      interval_seconds: 60,
    });
    const lastRun: JobRunRecord = {
      id: 'r1',
      job_id: 'j1',
      started_at: new Date('2025-01-15T10:00:00Z'),
      finished_at: null,
      status: 'success',
      error_message: null,
      attempt: 1,
    };
    const next = getNextRunAt(job, lastRun, new Date('2025-01-15T10:00:00Z'));
    expect(next.getTime()).toBe(new Date('2025-01-15T10:01:00Z').getTime());
  });
});

describe('isDue', () => {
  it('returns true when now >= next run', () => {
    const job = baseJob({
      schedule_type: 'interval',
      schedule_expression: null,
      interval_seconds: 60,
      created_at: new Date('2025-01-15T09:00:00Z'),
    });
    const now = new Date('2025-01-15T09:02:00Z');
    expect(isDue(job, null, now)).toBe(true);
  });
  it('returns false when now < next run', () => {
    const job = baseJob({
      schedule_type: 'interval',
      schedule_expression: null,
      interval_seconds: 300,
      created_at: new Date('2025-01-15T10:00:00Z'),
    });
    const now = new Date('2025-01-15T10:01:00Z');
    expect(isDue(job, null, now)).toBe(false);
  });
});
