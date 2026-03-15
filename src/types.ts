/**
 * Domain and API types for GScheduler.
 */

export type ScheduleType = 'cron' | 'interval';
export type OverlapPolicy = 'skip' | 'queue' | 'parallel';
export type RetryBackoffType = 'fixed' | 'exponential';
export type JobRunStatus = 'running' | 'success' | 'failed';

export interface ScheduleInput {
  type: ScheduleType;
  expression?: string;
  intervalSeconds?: number;
}

export interface HandlerInput {
  type: 'http';
  url: string;
  method: string;
}

export interface RetryInput {
  maxAttempts: number;
  backoff: RetryBackoffType;
  initialDelaySeconds: number;
}

export interface CreateJobInput {
  name: string;
  schedule: ScheduleInput;
  handler: HandlerInput;
  overlapPolicy?: OverlapPolicy;
  retry?: RetryInput;
  enabled?: boolean;
}

export interface UpdateJobInput extends Partial<CreateJobInput> {}

export interface JobRecord {
  id: string;
  name: string;
  schedule_type: ScheduleType;
  schedule_expression: string | null;
  interval_seconds: number | null;
  handler_type: string;
  handler_config: { url: string; method: string };
  overlap_policy: OverlapPolicy;
  retry_max_attempts: number;
  retry_backoff_type: RetryBackoffType;
  retry_initial_delay_seconds: number;
  enabled: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface JobRunRecord {
  id: string;
  job_id: string;
  started_at: Date;
  finished_at: Date | null;
  status: JobRunStatus;
  error_message: string | null;
  attempt: number;
}

/** API response shape for a job (camelCase) */
export interface JobResponse {
  id: string;
  name: string;
  schedule: ScheduleInput;
  handler: HandlerInput;
  overlapPolicy: OverlapPolicy;
  retry: RetryInput;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

/** API response shape for a job run */
export interface JobRunResponse {
  runId: string;
  jobId: string;
  startedAt: string;
  finishedAt: string | null;
  status: JobRunStatus;
  errorMessage: string | null;
  attempt: number;
}

export function jobRecordToResponse(row: JobRecord): JobResponse {
  return {
    id: row.id,
    name: row.name,
    schedule:
      row.schedule_type === 'cron'
        ? { type: 'cron', expression: row.schedule_expression! }
        : { type: 'interval', intervalSeconds: row.interval_seconds! },
    handler: {
      type: row.handler_type as 'http',
      url: row.handler_config.url,
      method: row.handler_config.method,
    },
    overlapPolicy: row.overlap_policy,
    retry: {
      maxAttempts: row.retry_max_attempts,
      backoff: row.retry_backoff_type,
      initialDelaySeconds: row.retry_initial_delay_seconds,
    },
    enabled: row.enabled,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export function jobRunRecordToResponse(row: JobRunRecord): JobRunResponse {
  return {
    runId: row.id,
    jobId: row.job_id,
    startedAt: row.started_at.toISOString(),
    finishedAt: row.finished_at ? row.finished_at.toISOString() : null,
    status: row.status,
    errorMessage: row.error_message,
    attempt: row.attempt,
  };
}
