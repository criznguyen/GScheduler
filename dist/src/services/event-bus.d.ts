export interface PublishResult {
    messageId: string;
}
/**
 * Check if RabbitMQ is reachable (for health).
 */
export declare function checkRabbitMQ(): Promise<boolean>;
/**
 * Publish event to topic exchange. Returns messageId (correlationId) on confirm.
 */
export declare function publish(topic: string, routingKey: string, payload: Record<string, unknown>, headers?: Record<string, string>): Promise<PublishResult>;
/**
 * Close connection (for graceful shutdown).
 */
export declare function closeEventBus(): Promise<void>;
//# sourceMappingURL=event-bus.d.ts.map