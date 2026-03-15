import { runHealthCheck } from '../services/health.js';
export default async function healthRoutes(app, opts = {}) {
    const { rabbitMQChecker } = opts;
    app.get('/', async (_request, reply) => {
        const result = await runHealthCheck(rabbitMQChecker);
        const statusCode = result.status === 'ok' ? 200 : 503;
        return reply.status(statusCode).send(result);
    });
}
//# sourceMappingURL=health.js.map