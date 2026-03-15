/**
 * Execute a job's HTTP handler and return success/failure.
 */
import type { JobRecord } from '../src/types.js';
export interface ExecutionResult {
    success: boolean;
    statusCode?: number;
    errorMessage?: string;
}
export declare function executeJob(job: JobRecord): Promise<ExecutionResult>;
//# sourceMappingURL=executor.d.ts.map