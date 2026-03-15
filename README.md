# GScheduler — Job Scheduler & Event Bus

Job Scheduler API (CRUD jobs, runs, health) + Scheduler Worker (cron/interval execution with retry) + Event Bus HTTP gateway and SDK.

**Tech stack:** Node.js LTS, TypeScript, Fastify, PostgreSQL (pg), RabbitMQ (amqplib), Zod, Vitest.

---

## Quick start (local)

### Prerequisites

- Node.js 20+
- PostgreSQL 15
- RabbitMQ 3 (optional; set `EVENT_BUS_ENABLED=false` to disable)

### 1. Install and configure

```bash
npm install
cp .env.example .env
# Edit .env: set DATABASE_URL, RABBITMQ_URL, API_KEY
```

### 2. Run migrations

```bash
npm run migrate
# Or: npx tsx migrate.ts
```

### 3. Start API and Worker

```bash
# Terminal 1 — API
npm run dev
# or: npm run build && npm start

# Terminal 2 — Worker
npm run worker:dev
# or: npm run build && npm run worker
```

- API: http://localhost:3000  
- Health: http://localhost:3000/api/v1/health (no auth)

---

## Docker

```bash
# Build and run all services (API, Worker, Postgres, RabbitMQ)
docker compose up --build

# API: http://localhost:3000
# RabbitMQ management: http://localhost:15672 (guest/guest)
```

Override `API_KEY`:

```bash
API_KEY=my-secret docker compose up --build
```

Migrations run automatically on API container startup.

---

## Environment variables

| Variable | Description |
|--------|-------------|
| `DATABASE_URL` | PostgreSQL connection string (required) |
| `RABBITMQ_URL` | AMQP URL for Event Bus (required if Event Bus enabled) |
| `API_KEY` | Secret for `X-API-Key` header (required for auth) |
| `PORT` | API port (default 3000) |
| `EVENT_BUS_ENABLED` | Set to `false` to disable RabbitMQ check/publish |

See `.env.example`.

---

## API overview

Base path: `/api/v1`. All endpoints except health require header `X-API-Key: <API_KEY>`.

| Method | Path | Description |
|--------|------|-------------|
| POST | /jobs | Create job |
| GET | /jobs | List jobs (query: `enabled`, `page`, `limit`) |
| GET | /jobs/:id | Get job |
| PUT | /jobs/:id | Update job |
| DELETE | /jobs/:id | Delete job (204) |
| GET | /jobs/:id/runs | List runs (query: `page`, `limit`, `status`) |
| GET | /health | Health (DB + optional RabbitMQ); 200 or 503 |
| POST | /events/publish | Publish event (body: `topic`, `routingKey`, `payload`); 202 + `messageId` |

Full contract: [docs/sdlc/ba/technical/api-spec-job-scheduler.md](docs/sdlc/ba/technical/api-spec-job-scheduler.md) and [api-spec-event-bus.md](docs/sdlc/ba/technical/api-spec-event-bus.md).

---

## Event Bus SDK

Publish and subscribe from Node.js:

```bash
cd packages/event-bus-client && npm install && npm run build
```

```ts
import { publish, subscribe } from '@gscheduler/event-bus-client';

const url = process.env.RABBITMQ_URL!;
await publish(url, 'order.created', { orderId: '123' });

await subscribe(url, 'my-queue', 'order.#', async (payload) => {
  console.log(payload);
});
```

See [packages/event-bus-client/README.md](packages/event-bus-client/README.md).

---

## Tests

```bash
npm test
npm run test:coverage
```

Target: ≥90% coverage for repository, routes, and worker core.

---

## Project layout

- `src/` — API: server, routes (jobs, health, events), middleware (auth), repositories, services, schemas
- `worker/` — Scheduler worker: poll jobs, next-run (cron/interval), executor (HTTP), retry
- `migrations/` — SQL migrations (jobs, job_runs)
- `packages/event-bus-client/` — Event Bus SDK (publish + subscribe)

SDLC docs: [docs/sdlc/](docs/sdlc/) (PO, BA, architecture, API specs, test cases, implementation guide).
