import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { publishEventSchema, type PublishEventBody } from '../schemas/event.js';
import * as eventBus from '../services/event-bus.js';

export default async function eventsRoutes(app: FastifyInstance): Promise<void> {
  app.post<{
    Body: PublishEventBody;
  }>('/publish', async (request: FastifyRequest<{ Body: PublishEventBody }>, reply: FastifyReply) => {
    const parsed = publishEventSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: { code: 'VALIDATION_ERROR', message: parsed.error.message },
      });
    }
    const { topic, routingKey, payload, headers } = parsed.data;
    try {
      const result = await eventBus.publish(topic, routingKey, payload as Record<string, unknown>, headers);
      return reply.status(202).send({ messageId: result.messageId });
    } catch (err) {
      return reply.status(503).send({
        error: {
          code: 'SERVICE_UNAVAILABLE',
          message: err instanceof Error ? err.message : 'Event Bus unavailable',
        },
      });
    }
  });
}
