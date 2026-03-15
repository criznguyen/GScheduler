import amqp from 'amqplib';

const EXCHANGE = 'gscheduler.events';
const EXCHANGE_TYPE = 'topic';

let connection: { close(): Promise<void> } | null = null;
let channel: amqp.Channel | null = null;

export interface PublishResult {
  messageId: string;
}

/**
 * Get or create a confirmed channel and ensure exchange exists.
 */
async function getChannel(): Promise<amqp.Channel> {
  if (channel) return channel;
  const url = process.env.RABBITMQ_URL;
  if (!url) throw new Error('RABBITMQ_URL is required for Event Bus');
  const conn = await amqp.connect(url);
  connection = conn;
  channel = await conn.createConfirmChannel();
  await channel.assertExchange(EXCHANGE, EXCHANGE_TYPE, { durable: true });
  return channel;
}

/**
 * Check if RabbitMQ is reachable (for health).
 */
export async function checkRabbitMQ(): Promise<boolean> {
  try {
    const url = process.env.RABBITMQ_URL;
    if (!url) return false;
    const conn = await amqp.connect(url);
    await conn.close();
    return true;
  } catch {
    return false;
  }
}

/**
 * Publish event to topic exchange. Returns messageId (correlationId) on confirm.
 */
export async function publish(
  topic: string,
  routingKey: string,
  payload: Record<string, unknown>,
  headers: Record<string, string> = {}
): Promise<PublishResult> {
  const ch = await getChannel();
  const messageId = crypto.randomUUID();
  const content = Buffer.from(JSON.stringify(payload));
  return new Promise((resolve, reject) => {
    (ch as { publish: (ex: string, rk: string, data: Buffer, opts: object, cb: (err: Error | null) => void) => void }).publish(
      EXCHANGE,
      routingKey,
      content,
      {
        persistent: true,
        contentType: 'application/json',
        correlationId: messageId,
        headers: { ...headers, topic },
      },
      (err: Error | null) => {
        if (err) reject(err);
        else resolve({ messageId });
      }
    );
  });
}

/**
 * Close connection (for graceful shutdown).
 */
export async function closeEventBus(): Promise<void> {
  if (channel) {
    await channel.close();
    channel = null;
  }
  if (connection && typeof connection.close === 'function') {
    await connection.close();
    connection = null;
  }
}
