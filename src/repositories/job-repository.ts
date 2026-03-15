import type { Pool, PoolClient } from 'pg';
import type {
  JobRecord,
  JobRunRecord,
  CreateJobInput,
  UpdateJobInput,
  JobRunStatus,
} from '../types.js';
import { getPool } from '../db.js';

export interface ListJobsOptions {
  enabled?: boolean;
  page?: number;
  limit?: number;
}

export interface ListJobsResult {
  items: JobRecord[];
  total: number;
  page: number;
  limit: number;
}

export interface ListRunsOptions {
  page?: number;
  limit?: number;
  status?: JobRunStatus;
}

export interface ListRunsResult {
  items: JobRunRecord[];
  total: number;
  page: number;
  limit: number;
}

export class JobRepository {
  constructor(private pool: Pool = getPool()) {}

  async create(input: CreateJobInput): Promise<JobRecord> {
    const scheduleType = input.schedule.type;
    const scheduleExpression =
      scheduleType === 'cron' ? input.schedule.expression ?? null : null;
    const intervalSeconds =
      scheduleType === 'interval' ? input.schedule.intervalSeconds ?? null : null;
    const retry = input.retry ?? {
      maxAttempts: 0,
      backoff: 'exponential' as const,
      initialDelaySeconds: 60,
    };
    const row = await this.pool.query<JobRecord>(
      `INSERT INTO jobs (
        name, schedule_type, schedule_expression, interval_seconds,
        handler_type, handler_config, overlap_policy,
        retry_max_attempts, retry_backoff_type, retry_initial_delay_seconds,
        enabled
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *`,
      [
        input.name,
        scheduleType,
        scheduleExpression,
        intervalSeconds,
        input.handler.type,
        JSON.stringify({
          url: input.handler.url,
          method: input.handler.method,
        }),
        input.overlapPolicy ?? 'skip',
        retry.maxAttempts,
        retry.backoff,
        retry.initialDelaySeconds,
        input.enabled ?? true,
      ]
    );
    return row.rows[0]!;
  }

  async update(id: string, input: UpdateJobInput): Promise<JobRecord | null> {
    const existing = await this.getById(id);
    if (!existing) return null;

    const scheduleType = input.schedule?.type ?? existing.schedule_type;
    const scheduleExpression =
      scheduleType === 'cron'
        ? (input.schedule?.expression ?? existing.schedule_expression)
        : null;
    const intervalSeconds =
      scheduleType === 'interval'
        ? (input.schedule?.intervalSeconds ?? existing.interval_seconds)
        : null;
    const retry = input.retry ?? {
      maxAttempts: existing.retry_max_attempts,
      backoff: existing.retry_backoff_type,
      initialDelaySeconds: existing.retry_initial_delay_seconds,
    };

    const row = await this.pool.query<JobRecord>(
      `UPDATE jobs SET
        name = COALESCE($2, name),
        schedule_type = COALESCE($3, schedule_type),
        schedule_expression = $4,
        interval_seconds = $5,
        handler_type = COALESCE($6, handler_type),
        handler_config = COALESCE($7, handler_config),
        overlap_policy = COALESCE($8, overlap_policy),
        retry_max_attempts = COALESCE($9, retry_max_attempts),
        retry_backoff_type = COALESCE($10, retry_backoff_type),
        retry_initial_delay_seconds = COALESCE($11, retry_initial_delay_seconds),
        enabled = COALESCE($12, enabled),
        updated_at = now()
      WHERE id = $1
      RETURNING *`,
      [
        id,
        input.name ?? existing.name,
        scheduleType,
        scheduleExpression,
        intervalSeconds,
        input.handler?.type ?? existing.handler_type,
        input.handler
          ? JSON.stringify({
              url: input.handler.url,
              method: input.handler.method,
            })
          : existing.handler_config,
        input.overlapPolicy ?? existing.overlap_policy,
        retry.maxAttempts,
        retry.backoff,
        retry.initialDelaySeconds,
        input.enabled ?? existing.enabled,
      ]
    );
    return row.rows[0] ?? null;
  }

  async delete(id: string): Promise<boolean> {
    const r = await this.pool.query('DELETE FROM jobs WHERE id = $1', [id]);
    return (r.rowCount ?? 0) > 0;
  }

  async getById(id: string): Promise<JobRecord | null> {
    const row = await this.pool.query<JobRecord>(
      'SELECT * FROM jobs WHERE id = $1',
      [id]
    );
    return row.rows[0] ?? null;
  }

  async list(options: ListJobsOptions = {}): Promise<ListJobsResult> {
    const page = Math.max(1, options.page ?? 1);
    const limit = Math.min(100, Math.max(1, options.limit ?? 20));
    const offset = (page - 1) * limit;

    let where = '1=1';
    const params: unknown[] = [];
    let i = 1;
    if (options.enabled !== undefined) {
      where += ` AND enabled = $${i++}`;
      params.push(options.enabled);
    }
    params.push(limit, offset);

    const countResult = await this.pool.query<{ count: string }>(
      `SELECT COUNT(*) AS count FROM jobs WHERE ${where}`,
      params.slice(0, params.length - 2)
    );
    const total = parseInt(countResult.rows[0]?.count ?? '0', 10);

    const listResult = await this.pool.query<JobRecord>(
      `SELECT * FROM jobs WHERE ${where} ORDER BY created_at DESC LIMIT $${i} OFFSET $${i + 1}`,
      params
    );

    return {
      items: listResult.rows,
      total,
      page,
      limit,
    };
  }

  async listEnabledForWorker(): Promise<JobRecord[]> {
    const r = await this.pool.query<JobRecord>(
      'SELECT * FROM jobs WHERE enabled = true ORDER BY id'
    );
    return r.rows;
  }

  async getRuns(
    jobId: string,
    options: ListRunsOptions = {}
  ): Promise<ListRunsResult | null> {
    const job = await this.getById(jobId);
    if (!job) return null;

    const page = Math.max(1, options.page ?? 1);
    const limit = Math.min(100, Math.max(1, options.limit ?? 20));
    const offset = (page - 1) * limit;

    let where = 'job_id = $1';
    const params: unknown[] = [jobId];
    let i = 2;
    if (options.status) {
      where += ` AND status = $${i++}`;
      params.push(options.status);
    }
    params.push(limit, offset);

    const countResult = await this.pool.query<{ count: string }>(
      `SELECT COUNT(*) AS count FROM job_runs WHERE ${where}`,
      params.slice(0, params.length - 2)
    );
    const total = parseInt(countResult.rows[0]?.count ?? '0', 10);

    const listResult = await this.pool.query<JobRunRecord>(
      `SELECT * FROM job_runs WHERE ${where} ORDER BY started_at DESC LIMIT $${i} OFFSET $${i + 1}`,
      params
    );

    return {
      items: listResult.rows,
      total,
      page,
      limit,
    };
  }

  async createRun(jobId: string, attempt: number): Promise<JobRunRecord> {
    const r = await this.pool.query<JobRunRecord>(
      `INSERT INTO job_runs (job_id, status, attempt) VALUES ($1, 'running', $2) RETURNING *`,
      [jobId, attempt]
    );
    return r.rows[0]!;
  }

  async completeRun(
    runId: string,
    status: 'success' | 'failed',
    errorMessage: string | null = null
  ): Promise<void> {
    await this.pool.query(
      `UPDATE job_runs SET finished_at = now(), status = $2, error_message = $3 WHERE id = $1`,
      [runId, status, errorMessage]
    );
  }

  async countRunningByJobId(jobId: string): Promise<number> {
    const r = await this.pool.query<{ count: string }>(
      `SELECT COUNT(*) AS count FROM job_runs WHERE job_id = $1 AND status = 'running'`,
      [jobId]
    );
    return parseInt(r.rows[0]?.count ?? '0', 10);
  }

  async tryAdvisoryLock(jobId: string, client?: PoolClient): Promise<boolean> {
    const c = client ?? await this.pool.connect();
    try {
      const key = hashJobIdToInt(jobId);
      const r = await c.query<{ pg_try_advisory_lock: boolean }>(
        'SELECT pg_try_advisory_lock($1) AS pg_try_advisory_lock',
        [key]
      );
      return r.rows[0]?.pg_try_advisory_lock ?? false;
    } finally {
      if (!client) c.release();
    }
  }

  async releaseAdvisoryLock(
    jobId: string,
    client?: PoolClient
  ): Promise<void> {
    const c = client ?? await this.pool.connect();
    try {
      const key = hashJobIdToInt(jobId);
      await c.query('SELECT pg_advisory_unlock($1)', [key]);
    } finally {
      if (!client) c.release();
    }
  }

  /** Get the most recent run (by started_at) for a job. Used for interval next-run and retry. */
  async getLastRun(jobId: string): Promise<JobRunRecord | null> {
    const r = await this.pool.query<JobRunRecord>(
      'SELECT * FROM job_runs WHERE job_id = $1 ORDER BY started_at DESC LIMIT 1',
      [jobId]
    );
    return r.rows[0] ?? null;
  }
}

function hashJobIdToInt(jobId: string): number {
  let h = 0;
  for (let i = 0; i < jobId.length; i++) {
    h = (h << 5) - h + jobId.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}
