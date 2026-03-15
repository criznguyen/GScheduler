import type { Pool, PoolClient } from 'pg';
import type { JobRecord, JobRunRecord, CreateJobInput, UpdateJobInput, JobRunStatus } from '../types.js';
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
export declare class JobRepository {
    private pool;
    constructor(pool?: Pool);
    create(input: CreateJobInput): Promise<JobRecord>;
    update(id: string, input: UpdateJobInput): Promise<JobRecord | null>;
    delete(id: string): Promise<boolean>;
    getById(id: string): Promise<JobRecord | null>;
    list(options?: ListJobsOptions): Promise<ListJobsResult>;
    listEnabledForWorker(): Promise<JobRecord[]>;
    getRuns(jobId: string, options?: ListRunsOptions): Promise<ListRunsResult | null>;
    createRun(jobId: string, attempt: number): Promise<JobRunRecord>;
    completeRun(runId: string, status: 'success' | 'failed', errorMessage?: string | null): Promise<void>;
    countRunningByJobId(jobId: string): Promise<number>;
    tryAdvisoryLock(jobId: string, client?: PoolClient): Promise<boolean>;
    releaseAdvisoryLock(jobId: string, client?: PoolClient): Promise<void>;
    /** Get the most recent run (by started_at) for a job. Used for interval next-run and retry. */
    getLastRun(jobId: string): Promise<JobRunRecord | null>;
}
//# sourceMappingURL=job-repository.d.ts.map