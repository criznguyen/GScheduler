import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { runHealthCheck } from '../services/health.js';
import type { RabbitMQChecker } from '../services/health.js';

export default async function healthRoutes(
  app: FastifyInstance,
  opts: { rabbitMQChecker?: RabbitMQChecker | null } = {}
): Promise<void> {
  const { rabbitMQChecker } = opts;

  app.get('/', async (_request: FastifyRequest, reply: FastifyReply) => {
    const result = await runHealthCheck(rabbitMQChecker);
    const statusCode = result.status === 'ok' ? 200 : 503;
    return reply.status(statusCode).send(result);
  });
}
