import { getPool } from '../db.js';
export class JobRepository {
    pool;
    constructor(pool = getPool()) {
        this.pool = pool;
    }
    async create(input) {
        const scheduleType = input.schedule.type;
        const scheduleExpression = scheduleType === 'cron' ? input.schedule.expression ?? null : null;
        const intervalSeconds = scheduleType === 'interval' ? input.schedule.intervalSeconds ?? null : null;
        const retry = input.retry ?? {
            maxAttempts: 0,
            backoff: 'exponential',
            initialDelaySeconds: 60,
        };
        const row = await this.pool.query(`INSERT INTO jobs (
        name, schedule_type, schedule_expression, interval_seconds,
        handler_type, handler_config, overlap_policy,
        retry_max_attempts, retry_backoff_type, retry_initial_delay_seconds,
        enabled
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *`, [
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
        ]);
        return row.rows[0];
    }
    async update(id, input) {
        const existing = await this.getById(id);
        if (!existing)
            return null;
        const scheduleType = input.schedule?.type ?? existing.schedule_type;
        const scheduleExpression = scheduleType === 'cron'
            ? (input.schedule?.expression ?? existing.schedule_expression)
            : null;
        const intervalSeconds = scheduleType === 'interval'
            ? (input.schedule?.intervalSeconds ?? existing.interval_seconds)
            : null;
        const retry = input.retry ?? {
            maxAttempts: existing.retry_max_attempts,
            backoff: existing.retry_backoff_type,
            initialDelaySeconds: existing.retry_initial_delay_seconds,
        };
        const row = await this.pool.query(`UPDATE jobs SET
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
      RETURNING *`, [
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
        ]);
        return row.rows[0] ?? null;
    }
    async delete(id) {
        const r = await this.pool.query('DELETE FROM jobs WHERE id = $1', [id]);
        return (r.rowCount ?? 0) > 0;
    }
    async getById(id) {
        const row = await this.pool.query('SELECT * FROM jobs WHERE id = $1', [id]);
        return row.rows[0] ?? null;
    }
    async list(options = {}) {
        const page = Math.max(1, options.page ?? 1);
        const limit = Math.min(100, Math.max(1, options.limit ?? 20));
        const offset = (page - 1) * limit;
        let where = '1=1';
        const params = [];
        let i = 1;
        if (options.enabled !== undefined) {
            where += ` AND enabled = $${i++}`;
            params.push(options.enabled);
        }
        params.push(limit, offset);
        const countResult = await this.pool.query(`SELECT COUNT(*) AS count FROM jobs WHERE ${where}`, params.slice(0, params.length - 2));
        const total = parseInt(countResult.rows[0]?.count ?? '0', 10);
        const listResult = await this.pool.query(`SELECT * FROM jobs WHERE ${where} ORDER BY created_at DESC LIMIT $${i} OFFSET $${i + 1}`, params);
        return {
            items: listResult.rows,
            total,
            page,
            limit,
        };
    }
    async listEnabledForWorker() {
        const r = await this.pool.query('SELECT * FROM jobs WHERE enabled = true ORDER BY id');
        return r.rows;
    }
    async getRuns(jobId, options = {}) {
        const job = await this.getById(jobId);
        if (!job)
            return null;
        const page = Math.max(1, options.page ?? 1);
        const limit = Math.min(100, Math.max(1, options.limit ?? 20));
        const offset = (page - 1) * limit;
        let where = 'job_id = $1';
        const params = [jobId];
        let i = 2;
        if (options.status) {
            where += ` AND status = $${i++}`;
            params.push(options.status);
        }
        params.push(limit, offset);
        const countResult = await this.pool.query(`SELECT COUNT(*) AS count FROM job_runs WHERE ${where}`, params.slice(0, params.length - 2));
        const total = parseInt(countResult.rows[0]?.count ?? '0', 10);
        const listResult = await this.pool.query(`SELECT * FROM job_runs WHERE ${where} ORDER BY started_at DESC LIMIT $${i} OFFSET $${i + 1}`, params);
        return {
            items: listResult.rows,
            total,
            page,
            limit,
        };
    }
    async createRun(jobId, attempt) {
        const r = await this.pool.query(`INSERT INTO job_runs (job_id, status, attempt) VALUES ($1, 'running', $2) RETURNING *`, [jobId, attempt]);
        return r.rows[0];
    }
    async completeRun(runId, status, errorMessage = null) {
        await this.pool.query(`UPDATE job_runs SET finished_at = now(), status = $2, error_message = $3 WHERE id = $1`, [runId, status, errorMessage]);
    }
    async countRunningByJobId(jobId) {
        const r = await this.pool.query(`SELECT COUNT(*) AS count FROM job_runs WHERE job_id = $1 AND status = 'running'`, [jobId]);
        return parseInt(r.rows[0]?.count ?? '0', 10);
    }
    async tryAdvisoryLock(jobId, client) {
        const c = client ?? await this.pool.connect();
        try {
            const key = hashJobIdToInt(jobId);
            const r = await c.query('SELECT pg_try_advisory_lock($1) AS pg_try_advisory_lock', [key]);
            return r.rows[0]?.pg_try_advisory_lock ?? false;
        }
        finally {
            if (!client)
                c.release();
        }
    }
    async releaseAdvisoryLock(jobId, client) {
        const c = client ?? await this.pool.connect();
        try {
            const key = hashJobIdToInt(jobId);
            await c.query('SELECT pg_advisory_unlock($1)', [key]);
        }
        finally {
            if (!client)
                c.release();
        }
    }
    /** Get the most recent run (by started_at) for a job. Used for interval next-run and retry. */
    async getLastRun(jobId) {
        const r = await this.pool.query('SELECT * FROM job_runs WHERE job_id = $1 ORDER BY started_at DESC LIMIT 1', [jobId]);
        return r.rows[0] ?? null;
    }
}
function hashJobIdToInt(jobId) {
    let h = 0;
    for (let i = 0; i < jobId.length; i++) {
        h = (h << 5) - h + jobId.charCodeAt(i);
        h |= 0;
    }
    return Math.abs(h);
}
//# sourceMappingURL=job-repository.js.map