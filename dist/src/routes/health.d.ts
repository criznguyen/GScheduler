import type { FastifyInstance } from 'fastify';
import type { RabbitMQChecker } from '../services/health.js';
export default function healthRoutes(app: FastifyInstance, opts?: {
    rabbitMQChecker?: RabbitMQChecker | null;
}): Promise<void>;
//# sourceMappingURL=health.d.ts.map