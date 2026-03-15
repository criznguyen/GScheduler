export function getRetryDelayMs(job, attempt) {
    const initial = job.retry_initial_delay_seconds * 1000;
    if (job.retry_backoff_type === 'fixed')
        return initial;
    return initial * Math.pow(2, attempt - 1);
}
//# sourceMappingURL=retry.js.map