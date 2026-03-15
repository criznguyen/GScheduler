/**
 * Scheduler Worker: polls enabled jobs every 30s, computes next run,
 * executes due jobs (HTTP handler), writes job_runs, handles retry and overlap.
 */
import { getPool } from '../src/db.js';
import { JobRepository } from '../src/repositories/job-repository.js';
import { isDue } from './next-run.js';
import { executeJob } from './executor.js';
import { getRetryDelayMs } from './retry.js';
const POLL_INTERVAL_MS = 30_000; // 30 seconds
const runningJobs = new Map(); // in-process lock per job
async function runOne(job, repo, attempt) {
    const run = await repo.createRun(job.id, attempt);
    try {
        const result = await executeJob(job);
        if (result.success) {
            await repo.completeRun(run.id, 'success');
        }
        else {
            await repo.completeRun(run.id, 'failed', result.errorMessage ?? 'Unknown error');
            if (attempt < job.retry_max_attempts) {
                const delayMs = getRetryDelayMs(job, attempt);
                setTimeout(() => runOne(job, repo, attempt + 1), delayMs);
            }
        }
    }
    catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        await repo.completeRun(run.id, 'failed', msg);
        if (attempt < job.retry_max_attempts) {
            const delayMs = getRetryDelayMs(job, attempt);
            setTimeout(() => runOne(job, repo, attempt + 1), delayMs);
        }
    }
    finally {
        runningJobs.delete(job.id);
    }
}
async function tryRunJob(job, repo) {
    if (runningJobs.get(job.id))
        return;
    const runningCount = await repo.countRunningByJobId(job.id);
    if (job.overlap_policy === 'skip' && runningCount > 0)
        return;
    if (job.overlap_policy === 'queue' && runningCount > 0)
        return;
    const lastRun = await repo.getLastRun(job.id);
    if (!isDue(job, lastRun, new Date()))
        return;
    runningJobs.set(job.id, true);
    runOne(job, repo, 1).catch((err) => {
        console.error(`Job ${job.id} run failed:`, err);
        runningJobs.delete(job.id);
    });
}
async function tick(repo) {
    const jobs = await repo.listEnabledForWorker();
    for (const job of jobs) {
        try {
            await tryRunJob(job, repo);
        }
        catch (err) {
            console.error(`Error processing job ${job.id}:`, err);
        }
    }
}
async function main() {
    const pool = getPool();
    const repo = new JobRepository(pool);
    console.log('GScheduler Worker started. Polling every 30s.');
    tick(repo);
    setInterval(() => tick(repo), POLL_INTERVAL_MS);
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});
//# sourceMappingURL=index.js.map