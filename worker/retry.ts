/**
 * Retry backoff: compute delay in ms until next attempt.
 */
import type { JobRecord } from '../src/types.js';

export function getRetryDelayMs(job: JobRecord, attempt: number): number {
  const initial = job.retry_initial_delay_seconds * 1000;
  if (job.retry_backoff_type === 'fixed') return initial;
  return initial * Math.pow(2, attempt - 1);
}
