import { z } from 'zod';

const scheduleSchema = z
  .object({
    type: z.enum(['cron', 'interval']),
    expression: z.string().optional(),
    intervalSeconds: z.number().int().positive().optional(),
  })
  .refine(
    (data) => {
      if (data.type === 'cron') return !!data.expression;
      if (data.type === 'interval') return data.intervalSeconds != null && data.intervalSeconds > 0;
      return false;
    },
    { message: 'cron requires expression; interval requires intervalSeconds' }
  );

const handlerSchema = z.object({
  type: z.literal('http'),
  url: z.string().url(),
  method: z.string().min(1).max(20),
});

const retrySchema = z.object({
  maxAttempts: z.number().int().min(0),
  backoff: z.enum(['fixed', 'exponential']),
  initialDelaySeconds: z.number().int().min(0),
});

export const createJobSchema = z.object({
  name: z.string().min(1).max(255),
  schedule: scheduleSchema,
  handler: handlerSchema,
  overlapPolicy: z.enum(['skip', 'queue', 'parallel']).optional().default('skip'),
  retry: retrySchema.optional(),
  enabled: z.boolean().optional().default(true),
});

export const updateJobSchema = createJobSchema.partial();

export const listJobsQuerySchema = z.object({
  enabled: z
    .string()
    .optional()
    .transform((v) => (v === 'true' ? true : v === 'false' ? false : undefined)),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const listRunsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  status: z.enum(['running', 'success', 'failed']).optional(),
});

export const jobIdParamSchema = z.object({
  id: z.string().uuid(),
});

export type CreateJobBody = z.infer<typeof createJobSchema>;
export type UpdateJobBody = z.infer<typeof updateJobSchema>;
export type ListJobsQuery = z.infer<typeof listJobsQuerySchema>;
export type ListRunsQuery = z.infer<typeof listRunsQuerySchema>;
