import { publishEventSchema } from '../schemas/event.js';
import * as eventBus from '../services/event-bus.js';
export default async function eventsRoutes(app) {
    app.post('/publish', async (request, reply) => {
        const parsed = publishEventSchema.safeParse(request.body);
        if (!parsed.success) {
            return reply.status(400).send({
                error: { code: 'VALIDATION_ERROR', message: parsed.error.message },
            });
        }
        const { topic, routingKey, payload, headers } = parsed.data;
        try {
            const result = await eventBus.publish(topic, routingKey, payload, headers);
            return reply.status(202).send({ messageId: result.messageId });
        }
        catch (err) {
            return reply.status(503).send({
                error: {
                    code: 'SERVICE_UNAVAILABLE',
                    message: err instanceof Error ? err.message : 'Event Bus unavailable',
                },
            });
        }
    });
}
//# sourceMappingURL=events.js.map