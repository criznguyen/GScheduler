import { z } from 'zod';

export const publishEventSchema = z.object({
  topic: z.string().min(1).max(255),
  routingKey: z.string().min(1).max(255),
  payload: z.record(z.unknown()),
  headers: z.record(z.string()).optional().default({}),
});

export type PublishEventBody = z.infer<typeof publishEventSchema>;
