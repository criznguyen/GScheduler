/**
 * GScheduler Event Bus client — publish and subscribe via RabbitMQ topic exchange.
 */
import amqp from 'amqplib';

const DEFAULT_EXCHANGE = 'gscheduler.events';
const EXCHANGE_TYPE = 'topic';

export interface PublishOptions {
  exchange?: string;
  persistent?: boolean;
  headers?: Record<string, string>;
}

/**
 * Publish an event to the topic exchange.
 * @param connectionUrl - RabbitMQ URL (e.g. amqp://guest:guest@localhost:5672/)
 * @param routingKey - Topic routing key (e.g. "order.created")
 * @param payload - JSON-serializable payload
 * @param options - Optional exchange name and message options
 * @returns messageId (correlationId) when confirmed
 */
export async function publish(
  connectionUrl: string,
  routingKey: string,
  payload: Record<string, unknown>,
  options: PublishOptions = {}
): Promise<string> {
  const conn = await amqp.connect(connectionUrl);
  const channel = await conn.createConfirmChannel();
  const exchange = options.exchange ?? DEFAULT_EXCHANGE;
  await channel.assertExchange(exchange, EXCHANGE_TYPE, { durable: true });
  const messageId = crypto.randomUUID();
  const content = Buffer.from(JSON.stringify(payload));
  return new Promise((resolve, reject) => {
    channel.publish(
      exchange,
      routingKey,
      content,
      {
        persistent: options.persistent ?? true,
        contentType: 'application/json',
        correlationId: messageId,
        headers: options.headers ?? {},
      },
      (err) => {
        channel.close().catch(() => {});
        conn.close().catch(() => {});
        if (err) reject(err);
        else resolve(messageId);
      }
    );
  });
}

export interface SubscribeOptions {
  exchange?: string;
  queueOptions?: { durable?: boolean; exclusive?: boolean };
}

export type MessageHandler = (payload: Record<string, unknown>, raw: amqp.ConsumeMessage) => void | Promise<void>;

/**
 * Subscribe to events from the topic exchange with a binding pattern.
 * @param connectionUrl - RabbitMQ URL
 * @param queueName - Name of the queue (created if not exists)
 * @param routingKeyPattern - Topic pattern (e.g. "order.#", "order.created")
 * @param handler - Callback receiving parsed payload; ack is called after handler resolves; nack on throw
 * @param options - Optional exchange and queue options
 */
export async function subscribe(
  connectionUrl: string,
  queueName: string,
  routingKeyPattern: string,
  handler: MessageHandler,
  options: SubscribeOptions = {}
): Promise<() => Promise<void>> {
  const conn = await amqp.connect(connectionUrl);
  const channel = await conn.createChannel();
  const exchange = options.exchange ?? DEFAULT_EXCHANGE;
  await channel.assertExchange(exchange, EXCHANGE_TYPE, { durable: true });
  await channel.assertQueue(queueName, { durable: true, ...options.queueOptions });
  await channel.bindQueue(queueName, exchange, routingKeyPattern);

  await channel.consume(
    queueName,
    async (msg) => {
      if (!msg) return;
      try {
        const payload = JSON.parse(msg.content.toString()) as Record<string, unknown>;
        await handler(payload, msg);
        channel.ack(msg);
      } catch (err) {
        channel.nack(msg, false, false);
      }
    },
    { noAck: false }
  );

  return async () => {
    await channel.close();
    await conn.close();
  };
}
