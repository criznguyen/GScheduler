# Team Breakdown — Job Scheduler & Event Bus (GScheduler)

**Phiên bản:** 1.0  
**Ngày:** 2025-03-15  
**Nguồn:** [API specs](./api-spec-job-scheduler.md), [api-spec-event-bus.md](./api-spec-event-bus.md), [architecture](../../architecture/container-diagram.md)

---

## Tổng quan module

| Module / Team        | Scope                                      | Dependencies / Inputs           |
|----------------------|--------------------------------------------|---------------------------------|
| **Scheduler API**    | REST API, auth, DB access (jobs, runs)      | API spec Job Scheduler, FRS    |
| **Scheduler Worker** | Poll jobs, cron/interval, execute, retry   | DB (jobs, job_runs), API spec  |
| **Event Bus — Gateway** | (Optional) HTTP publish endpoint        | API spec Event Bus, RabbitMQ   |
| **Event Bus — SDK/Client** | Publish/Subscribe client lib (Node, Go, …) | RabbitMQ, AMQP contract        |
| **Deployment / DevOps** | CI/CD, container, DB migration, runbook | Architecture, API health       |

---

## Chi tiết từng module

### 1. Scheduler API

| Task | Mô tả | Deliverable |
|------|--------|-------------|
| API framework & routing | Khởi tạo project, routing `/api/v1/jobs`, `/api/v1/health` | Codebase, route definitions |
| POST/GET/PUT/DELETE jobs | CRUD jobs theo [api-spec-job-scheduler.md](./api-spec-job-scheduler.md) | Endpoints, validation |
| GET jobs/:id/runs | Lịch sử runs, pagination, filter status | Endpoint, query layer |
| Auth middleware | Token/API key validation (FR-009) | Middleware, config |
| Health endpoint | GET /health, check DB (và optional RabbitMQ) | Endpoint, health checks |
| Job store (DB) | Schema jobs, job_runs; migrations | Migrations, repository layer |
| Unit tests | Coverage ≥ 90% cho API layer | Tests |

**Dependencies**: Technical spec (API spec), FRS FR-001, FR-004, FR-005, FR-009, FR-010.

---

### 2. Scheduler Worker

| Task | Mô tả | Deliverable |
|------|--------|-------------|
| Worker process bootstrap | Load config, connect DB | Process entrypoint |
| Job loader | Định kỳ load enabled jobs từ DB | Polling/scheduler loop |
| Cron/interval evaluation | Parse cron expression hoặc interval, tính next run | Lib + logic |
| Execution engine | Gọi handler (HTTP callback hoặc script), timeout | Executor, HTTP client |
| Run history | Ghi start/end/status/error vào job_runs | DB writes |
| Overlap policy | Skip/queue/parallel khi job đang chạy | Logic theo config |
| Retry & backoff | Retry failed runs, exponential/fixed backoff | Retry logic |
| Lock / single-run | Advisory lock hoặc leader để tránh duplicate (multi instance) | Lock mechanism |
| Unit tests | Coverage ≥ 90% cho core logic | Tests |

**Dependencies**: Same DB schema as API (jobs, job_runs); FRS FR-002, FR-003; API spec (schedule types, handler types).

---

### 3. Event Bus — HTTP Gateway (optional)

| Task | Mô tả | Deliverable |
|------|--------|-------------|
| POST /events/publish | Nhận payload, publish lên RabbitMQ (exchange + routing key) | Endpoint, publisher |
| RabbitMQ connection | Connection pool, publisher confirm | Client config |
| Auth | API key/token cho publish | Reuse Scheduler API auth |
| Error handling | 502/503 khi broker down | Response codes |

**Dependencies**: [api-spec-event-bus.md](./api-spec-event-bus.md), RabbitMQ, ADR-001.

---

### 4. Event Bus — SDK / Client

| Task | Mô tả | Deliverable |
|------|--------|-------------|
| Publish client | Connect AMQP, publish to exchange + routing key, confirm | SDK API (e.g. `publish(topic, payload)`) |
| Subscribe client | Connect, create/use queue, bind, consume, ack/nack | SDK API (e.g. `subscribe(queue, handler)`) |
| Docs & examples | README, connection config, example publish/subscribe | Docs, sample code |
| Packaging | NPM package / Go module / PyPI (tùy ngôn ngữ) | Package publish |

**Dependencies**: RabbitMQ contract (exchange name, durable, persistent); FRS FR-006, FR-007. Consumer document trong api-spec-event-bus.md.

---

### 5. Deployment & DevOps

| Task | Mô tả | Deliverable |
|------|--------|-------------|
| Container build | Dockerfile cho Scheduler API, Scheduler Worker | Dockerfile(s), image |
| DB migrations | Chạy migrations (jobs, job_runs) trong pipeline/env | Migration runner, CI |
| RabbitMQ setup | Script/docs: tạo exchange, queue mẫu, binding (FR-008) | Script, runbook |
| CI/CD | Build, test, deploy (staging/production) | Pipeline config |
| Monitoring | Health check, metrics (job runs, publish count) — tùy chọn | Dashboards, alerts |

**Dependencies**: Architecture (container-diagram), ADR-001, ADR-002; release-and-monitor (Phase 7).

---

## Handoff

- **Tech Lead**: Review API spec, DB schema, và quyết định tech stack (phase 5b — tech-stack-and-decisions.md).
- **Senior Dev**: Implement theo thứ tự gợi ý trong implementation-guide.md (API → Worker → Event Bus SDK); unit test ≥ 90%.
- **QE**: Test plan và test cases (phase 5a) dùng API spec và FRS làm input.
