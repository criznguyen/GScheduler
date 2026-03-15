/**
 * Compute next run time for a job (cron or interval).
 */
import cronParser from 'cron-parser';
export function getNextRunAt(job, lastRun, fromDate = new Date()) {
    if (job.schedule_type === 'cron') {
        const expression = job.schedule_expression;
        const interval = cronParser.parseExpression(expression, {
            currentDate: fromDate,
            utc: true,
        });
        return interval.next().toDate();
    }
    // interval
    const seconds = job.interval_seconds ?? 60;
    const base = lastRun?.started_at ?? job.created_at;
    const baseTime = base instanceof Date ? base.getTime() : new Date(base).getTime();
    return new Date(baseTime + seconds * 1000);
}
/**
 * Check if a job is due to run at or before `now`.
 */
export function isDue(job, lastRun, now) {
    const next = getNextRunAt(job, lastRun, now);
    return now.getTime() >= next.getTime();
}
//# sourceMappingURL=next-run.js.map