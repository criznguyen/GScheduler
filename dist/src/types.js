/**
 * Domain and API types for GScheduler.
 */
export function jobRecordToResponse(row) {
    return {
        id: row.id,
        name: row.name,
        schedule: row.schedule_type === 'cron'
            ? { type: 'cron', expression: row.schedule_expression }
            : { type: 'interval', intervalSeconds: row.interval_seconds },
        handler: {
            type: row.handler_type,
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
export function jobRunRecordToResponse(row) {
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
//# sourceMappingURL=types.js.map