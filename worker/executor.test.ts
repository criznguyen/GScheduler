import { describe, it, expect, vi, beforeEach } from 'vitest';
import { executeJob } from './executor.js';
import type { JobRecord } from '../src/types.js';

const baseJob = (overrides: Partial<JobRecord> = {}): JobRecord =>
  ({
    id: 'j1',
    name: 'Test',
    schedule_type: 'http',
    handler_type: 'http',
    handler_config: { url: 'https://example.com/webhook', method: 'POST' },
    overlap_policy: 'skip',
    retry_max_attempts: 0,
    retry_backoff_type: 'exponential',
    retry_initial_delay_seconds: 60,
    enabled: true,
    schedule_expression: null,
    interval_seconds: null,
    created_at: new Date(),
    updated_at: new Date(),
    ...overrides,
  }) as JobRecord;

describe('executeJob', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  it('returns success on 2xx', async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: true, status: 200 } as Response);
    const result = await executeJob(baseJob());
    expect(result.success).toBe(true);
    expect(result.statusCode).toBe(200);
  });

  it('returns failure on 5xx', async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: false,
      status: 500,
      text: () => Promise.resolve('Server Error'),
    } as Response);
    const result = await executeJob(baseJob());
    expect(result.success).toBe(false);
    expect(result.errorMessage).toContain('500');
  });

  it('returns failure on fetch throw', async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('Network error'));
    const result = await executeJob(baseJob());
    expect(result.success).toBe(false);
    expect(result.errorMessage).toBe('Network error');
  });

  it('returns failure when handler config invalid', async () => {
    const j = baseJob({ handler_type: 'unknown', handler_config: {} as never });
    const result = await executeJob(j);
    expect(result.success).toBe(false);
  });
});
