import { describe, it, expect } from 'vitest';
import { getRetryDelayMs } from './retry.js';
import type { JobRecord } from '../src/types.js';

const job = (overrides: Partial<JobRecord> = {}): JobRecord =>
  ({
    retry_initial_delay_seconds: 60,
    retry_backoff_type: 'exponential',
    ...overrides,
  }) as JobRecord;

describe('getRetryDelayMs', () => {
  it('fixed: same delay every attempt', () => {
    const j = job({ retry_backoff_type: 'fixed', retry_initial_delay_seconds: 10 });
    expect(getRetryDelayMs(j, 1)).toBe(10_000);
    expect(getRetryDelayMs(j, 2)).toBe(10_000);
    expect(getRetryDelayMs(j, 3)).toBe(10_000);
  });

  it('exponential: doubles each attempt', () => {
    const j = job({ retry_backoff_type: 'exponential', retry_initial_delay_seconds: 1 });
    expect(getRetryDelayMs(j, 1)).toBe(1000);
    expect(getRetryDelayMs(j, 2)).toBe(2000);
    expect(getRetryDelayMs(j, 3)).toBe(4000);
  });
});
