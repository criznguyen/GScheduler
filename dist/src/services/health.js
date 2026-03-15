import { getPool } from '../db.js';
/**
 * Check database connectivity.
 */
export async function checkDb() {
    try {
        const pool = getPool();
        const client = await pool.connect();
        try {
            await client.query('SELECT 1');
            return 'ok';
        }
        finally {
            client.release();
        }
    }
    catch {
        return 'error';
    }
}
/**
 * Full health check: DB and optionally RabbitMQ.
 * Returns 503-style result when any required check fails.
 */
export async function runHealthCheck(rabbitMQChecker) {
    const checks = {
        db: await checkDb(),
    };
    const eventBusEnabled = process.env.EVENT_BUS_ENABLED !== 'false';
    if (eventBusEnabled && rabbitMQChecker) {
        try {
            checks.rabbitmq = (await rabbitMQChecker.check()) ? 'ok' : 'error';
        }
        catch {
            checks.rabbitmq = 'error';
        }
    }
    else if (eventBusEnabled && !rabbitMQChecker) {
        checks.rabbitmq = 'error';
    }
    else {
        checks.rabbitmq = 'disabled';
    }
    const dbOk = checks.db === 'ok';
    const rabbitOk = checks.rabbitmq === 'ok' || checks.rabbitmq === 'disabled';
    const status = dbOk && rabbitOk ? 'ok' : 'down';
    return { status, checks };
}
//# sourceMappingURL=health.js.map