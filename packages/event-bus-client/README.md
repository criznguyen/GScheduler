# @gscheduler/event-bus-client

Node.js client for the GScheduler Event Bus (RabbitMQ topic exchange). Publish events and subscribe with a routing key pattern.

## Install

From the monorepo root or inside `packages/event-bus-client`:

```bash
npm install
npm run build
```

## Usage

### Publish

```ts
import { publish } from '@gscheduler/event-bus-client';

const url = process.env.RABBITMQ_URL ?? 'amqp://guest:guest@localhost:5672/';
const messageId = await publish(url, 'order.created', {
  orderId: '123',
  amount: 99.99,
});
console.log('Published:', messageId);
```

### Subscribe

```ts
import { subscribe } from '@gscheduler/event-bus-client';

const url = process.env.RABBITMQ_URL ?? 'amqp://guest:guest@localhost:5672/';

const close = await subscribe(
  url,
  'my-service.order.events',
  'order.#',
  async (payload) => {
    console.log('Received:', payload);
  }
);

// Later: await close();
```

- **queueName**: Your service queue (durable).
- **routingKeyPattern**: Topic pattern, e.g. `order.#` (all order events) or `order.created`.
- **handler**: Async function; message is acked on success, nack'ed (no requeue) on throw.

## Environment

- `RABBITMQ_URL` — AMQP connection string (e.g. `amqp://user:pass@host:5672/vhost`).

## API spec

See [docs/sdlc/ba/technical/api-spec-event-bus.md](../../docs/sdlc/ba/technical/api-spec-event-bus.md) for the Event Bus contract and HTTP gateway (`POST /api/v1/events/publish`).
