import Fastify from 'fastify';
import cors from '@fastify/cors';
import { requireApiKey } from './middleware/auth.js';
import jobsRoutes from './routes/jobs.js';
import healthRoutes from './routes/health.js';
import eventsRoutes from './routes/events.js';
import { checkRabbitMQ } from './services/event-bus.js';
import { closePool } from './db.js';
import { closeEventBus } from './services/event-bus.js';
const PORT = parseInt(process.env.PORT ?? '3000', 10);
const API_KEY = process.env.API_KEY ?? '';
async function main() {
    const app = Fastify({ logger: true });
    await app.register(cors, { origin: true });
    if (API_KEY) {
        app.addHook('onRequest', (request, reply, done) => {
            if (request.url.startsWith('/api/v1/health'))
                return done();
            requireApiKey(API_KEY)(request, reply, done);
        });
    }
    await app.register(async (instance) => {
        await instance.register(healthRoutes, {
            prefix: '/health',
            rabbitMQChecker: { check: () => checkRabbitMQ() },
        });
        await instance.register(jobsRoutes, { prefix: '/jobs' });
        await instance.register(eventsRoutes, { prefix: '/events' });
    }, { prefix: '/api/v1' });
    try {
        await app.listen({ port: PORT, host: '0.0.0.0' });
        console.log(`GScheduler API listening on port ${PORT}`);
    }
    catch (err) {
        app.log.error(err);
        process.exit(1);
    }
    const shutdown = async () => {
        await app.close();
        await closeEventBus();
        await closePool();
        process.exit(0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
}
main().catch((err) => {
    console.error(err);
    process.exit(1);
});
//# sourceMappingURL=server.js.map