import { z } from 'zod';
export declare const createJobSchema: z.ZodObject<{
    name: z.ZodString;
    schedule: z.ZodEffects<z.ZodObject<{
        type: z.ZodEnum<["cron", "interval"]>;
        expression: z.ZodOptional<z.ZodString>;
        intervalSeconds: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        type: "cron" | "interval";
        expression?: string | undefined;
        intervalSeconds?: number | undefined;
    }, {
        type: "cron" | "interval";
        expression?: string | undefined;
        intervalSeconds?: number | undefined;
    }>, {
        type: "cron" | "interval";
        expression?: string | undefined;
        intervalSeconds?: number | undefined;
    }, {
        type: "cron" | "interval";
        expression?: string | undefined;
        intervalSeconds?: number | undefined;
    }>;
    handler: z.ZodObject<{
        type: z.ZodLiteral<"http">;
        url: z.ZodString;
        method: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        type: "http";
        url: string;
        method: string;
    }, {
        type: "http";
        url: string;
        method: string;
    }>;
    overlapPolicy: z.ZodDefault<z.ZodOptional<z.ZodEnum<["skip", "queue", "parallel"]>>>;
    retry: z.ZodOptional<z.ZodObject<{
        maxAttempts: z.ZodNumber;
        backoff: z.ZodEnum<["fixed", "exponential"]>;
        initialDelaySeconds: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        maxAttempts: number;
        backoff: "fixed" | "exponential";
        initialDelaySeconds: number;
    }, {
        maxAttempts: number;
        backoff: "fixed" | "exponential";
        initialDelaySeconds: number;
    }>>;
    enabled: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
}, "strip", z.ZodTypeAny, {
    name: string;
    schedule: {
        type: "cron" | "interval";
        expression?: string | undefined;
        intervalSeconds?: number | undefined;
    };
    handler: {
        type: "http";
        url: string;
        method: string;
    };
    overlapPolicy: "skip" | "queue" | "parallel";
    enabled: boolean;
    retry?: {
        maxAttempts: number;
        backoff: "fixed" | "exponential";
        initialDelaySeconds: number;
    } | undefined;
}, {
    name: string;
    schedule: {
        type: "cron" | "interval";
        expression?: string | undefined;
        intervalSeconds?: number | undefined;
    };
    handler: {
        type: "http";
        url: string;
        method: string;
    };
    overlapPolicy?: "skip" | "queue" | "parallel" | undefined;
    retry?: {
        maxAttempts: number;
        backoff: "fixed" | "exponential";
        initialDelaySeconds: number;
    } | undefined;
    enabled?: boolean | undefined;
}>;
export declare const updateJobSchema: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    schedule: z.ZodOptional<z.ZodEffects<z.ZodObject<{
        type: z.ZodEnum<["cron", "interval"]>;
        expression: z.ZodOptional<z.ZodString>;
        intervalSeconds: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        type: "cron" | "interval";
        expression?: string | undefined;
        intervalSeconds?: number | undefined;
    }, {
        type: "cron" | "interval";
        expression?: string | undefined;
        intervalSeconds?: number | undefined;
    }>, {
        type: "cron" | "interval";
        expression?: string | undefined;
        intervalSeconds?: number | undefined;
    }, {
        type: "cron" | "interval";
        expression?: string | undefined;
        intervalSeconds?: number | undefined;
    }>>;
    handler: z.ZodOptional<z.ZodObject<{
        type: z.ZodLiteral<"http">;
        url: z.ZodString;
        method: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        type: "http";
        url: string;
        method: string;
    }, {
        type: "http";
        url: string;
        method: string;
    }>>;
    overlapPolicy: z.ZodOptional<z.ZodDefault<z.ZodOptional<z.ZodEnum<["skip", "queue", "parallel"]>>>>;
    retry: z.ZodOptional<z.ZodOptional<z.ZodObject<{
        maxAttempts: z.ZodNumber;
        backoff: z.ZodEnum<["fixed", "exponential"]>;
        initialDelaySeconds: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        maxAttempts: number;
        backoff: "fixed" | "exponential";
        initialDelaySeconds: number;
    }, {
        maxAttempts: number;
        backoff: "fixed" | "exponential";
        initialDelaySeconds: number;
    }>>>;
    enabled: z.ZodOptional<z.ZodDefault<z.ZodOptional<z.ZodBoolean>>>;
}, "strip", z.ZodTypeAny, {
    name?: string | undefined;
    schedule?: {
        type: "cron" | "interval";
        expression?: string | undefined;
        intervalSeconds?: number | undefined;
    } | undefined;
    handler?: {
        type: "http";
        url: string;
        method: string;
    } | undefined;
    overlapPolicy?: "skip" | "queue" | "parallel" | undefined;
    retry?: {
        maxAttempts: number;
        backoff: "fixed" | "exponential";
        initialDelaySeconds: number;
    } | undefined;
    enabled?: boolean | undefined;
}, {
    name?: string | undefined;
    schedule?: {
        type: "cron" | "interval";
        expression?: string | undefined;
        intervalSeconds?: number | undefined;
    } | undefined;
    handler?: {
        type: "http";
        url: string;
        method: string;
    } | undefined;
    overlapPolicy?: "skip" | "queue" | "parallel" | undefined;
    retry?: {
        maxAttempts: number;
        backoff: "fixed" | "exponential";
        initialDelaySeconds: number;
    } | undefined;
    enabled?: boolean | undefined;
}>;
export declare const listJobsQuerySchema: z.ZodObject<{
    enabled: z.ZodEffects<z.ZodOptional<z.ZodString>, boolean | undefined, string | undefined>;
    page: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    limit: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
}, "strip", z.ZodTypeAny, {
    page: number;
    limit: number;
    enabled?: boolean | undefined;
}, {
    enabled?: string | undefined;
    page?: number | undefined;
    limit?: number | undefined;
}>;
export declare const listRunsQuerySchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    limit: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    status: z.ZodOptional<z.ZodEnum<["running", "success", "failed"]>>;
}, "strip", z.ZodTypeAny, {
    page: number;
    limit: number;
    status?: "running" | "success" | "failed" | undefined;
}, {
    status?: "running" | "success" | "failed" | undefined;
    page?: number | undefined;
    limit?: number | undefined;
}>;
export declare const jobIdParamSchema: z.ZodObject<{
    id: z.ZodString;
}, "strip", z.ZodTypeAny, {
    id: string;
}, {
    id: string;
}>;
export type CreateJobBody = z.infer<typeof createJobSchema>;
export type UpdateJobBody = z.infer<typeof updateJobSchema>;
export type ListJobsQuery = z.infer<typeof listJobsQuerySchema>;
export type ListRunsQuery = z.infer<typeof listRunsQuerySchema>;
//# sourceMappingURL=job.d.ts.map