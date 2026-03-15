export interface HealthCheckResult {
    status: 'ok' | 'degraded' | 'down';
    checks: {
        db: 'ok' | 'error';
        rabbitmq?: 'ok' | 'error' | 'disabled';
    };
}
export interface RabbitMQChecker {
    check(): Promise<boolean>;
}
/**
 * Check database connectivity.
 */
export declare function checkDb(): Promise<'ok' | 'error'>;
/**
 * Full health check: DB and optionally RabbitMQ.
 * Returns 503-style result when any required check fails.
 */
export declare function runHealthCheck(rabbitMQChecker?: RabbitMQChecker | null): Promise<HealthCheckResult>;
//# sourceMappingURL=health.d.ts.map