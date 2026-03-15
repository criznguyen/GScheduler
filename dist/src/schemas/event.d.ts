import { z } from 'zod';
export declare const publishEventSchema: z.ZodObject<{
    topic: z.ZodString;
    routingKey: z.ZodString;
    payload: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    headers: z.ZodDefault<z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>>;
}, "strip", z.ZodTypeAny, {
    headers: Record<string, string>;
    topic: string;
    routingKey: string;
    payload: Record<string, unknown>;
}, {
    topic: string;
    routingKey: string;
    payload: Record<string, unknown>;
    headers?: Record<string, string> | undefined;
}>;
export type PublishEventBody = z.infer<typeof publishEventSchema>;
//# sourceMappingURL=event.d.ts.map