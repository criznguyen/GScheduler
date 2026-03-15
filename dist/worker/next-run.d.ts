import type { JobRecord } from '../src/types.js';
import type { JobRunRecord } from '../src/types.js';
export declare function getNextRunAt(job: JobRecord, lastRun: JobRunRecord | null, fromDate?: Date): Date;
/**
 * Check if a job is due to run at or before `now`.
 */
export declare function isDue(job: JobRecord, lastRun: JobRunRecord | null, now: Date): boolean;
//# sourceMappingURL=next-run.d.ts.map