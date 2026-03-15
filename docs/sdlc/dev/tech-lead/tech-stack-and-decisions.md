# Tech Stack & Decisions — Job Scheduler & Event Bus (GScheduler)

**Phiên bản:** 1.0  
**Ngày:** 2025-03-15  
**Vai trò:** Tech Lead  
**Tham chiếu:** [ADR-001](../../architecture/ADR-001-use-rabbitmq-for-event-bus.md), [ADR-002](../../architecture/ADR-002-job-scheduler-architecture.md), [team-breakdown](../../ba/technical/team-breakdown-job-scheduler-event-bus.md)

---

## 1. Ngôn ngữ & runtime

- **Đề xuất**: **Node.js (LTS)** hoặc **Go** — tùy năng lực team và hệ sinh thái hiện tại.
  - **Node.js**: Nhanh triển khai, ecosystem npm (cron, HTTP, AMQP); phù hợp nếu các service khác đã dùng Node.
  - **Go**: Hiệu năng tốt, binary đơn giản deploy; phù hợp nếu ưu tiên throughput và tài nguyên thấp.
- **Quyết định cuối** do Tech Lead xác nhận với team; tài liệu này giữ ở mức đề xuất nếu chưa lock.

---

## 2. Framework & API

- **API (Scheduler)**:
  - **Node.js**: Express hoặc Fastify — REST, middleware auth, validation (e.g. Joi, Zod).
  - **Go**: Chi (hoặc Echo, Gin) — routing, middleware, binding/validation.
- **Cron / scheduling (Worker)**:
  - **Node.js**: `node-cron` hoặc thư viện cron-expression (đánh giá next run); có thể dùng `node-schedule` hoặc custom loop + DB poll.
  - **Go**: `robfig/cron/v3` hoặc custom ticker + DB poll.
- **Quy ước**: API version prefix `/api/v1`; error format thống nhất theo [API spec](../../ba/technical/api-spec-job-scheduler.md).

---

## 3. Job store (DB)

- **Chọn**: **PostgreSQL** hoặc **MySQL** (quen thuộc với team, đủ cho job + job_runs).
- **Schema tối thiểu**:
  - **jobs**: id (UUID), name, schedule_type (cron|interval), schedule_expression (cron) hoặc interval_seconds, handler_type, handler_config (JSON), overlap_policy, retry_max_attempts, retry_backoff, retry_initial_delay_seconds, enabled, created_at, updated_at.
  - **job_runs**: id (UUID), job_id (FK), started_at, finished_at, status (running|success|failed), error_message, attempt.
- **Migrations**: Dùng migration tool (e.g. node-pg-migrate, golang-migrate, Flyway) trong repo; chạy trong CI/CD khi deploy.
- **Connection**: Pool size phù hợp; env cho connection string (không commit secret).

---

## 4. RabbitMQ client

- **Event Bus (publish/subscribe)**:
  - **Node.js**: `amqplib` — channel, publish với confirm, consume với ack/nack.
  - **Go**: `streadway/amqp` hoặc `rabbitmq/amqp091-go` — tương tự.
- **Cấu hình**: Connection URL từ env; topic exchange (tên theo config, e.g. `gscheduler.events`); durable queue, persistent message.
- **HTTP gateway (optional)**: Nếu có POST /events/publish, API service cần kết nối RabbitMQ (publisher) và trả 202 khi broker confirm.

---

## 5. Auth (API)

- **Cơ chế**: **API Key** (header `X-API-Key`) hoặc **Bearer token** (JWT trong `Authorization`).
- **Validation**: Middleware kiểm tra key/token; invalid → 401; (tùy chọn) phân quyền đơn giản (read-only vs admin) → 403.
- **Lưu trữ**: API key / secret không lưu plaintext trong code; dùng env hoặc secret manager (Vault, K8s secret).

---

## 6. Deployment

- **Container**: Docker image cho **Scheduler API** và **Scheduler Worker** (có thể 2 Dockerfile hoặc multi-stage).
- **Orchestration**: Chạy trên **Kubernetes** hoặc **Docker Compose** (staging/dev); K8s: Deployment cho API và Worker, ConfigMap/Secret cho env.
- **DB**: PostgreSQL/MySQL chạy managed (RDS, Cloud SQL) hoặc K8s (StatefulSet / operator); migration chạy job init hoặc pipeline.
- **RabbitMQ**: Cluster hoặc single node (staging); production nên cluster + mirroring (xem ADR-001).
- **Health**: Endpoint `/api/v1/health` dùng cho K8s liveness/readiness; trả 503 khi DB hoặc RabbitMQ down (nếu check).

---

## 7. Tóm tắt quyết định

| Hạng mục | Quyết định |
|----------|------------|
| Ngôn ngữ | Node.js (LTS) hoặc Go — do Tech Lead xác nhận |
| API framework | Express/Fastify (Node) hoặc Chi/Echo (Go) |
| Job store | PostgreSQL hoặc MySQL; schema jobs + job_runs |
| RabbitMQ client | amqplib (Node) hoặc amqp091-go (Go) |
| Auth | API Key / Bearer token; middleware |
| Deployment | Docker; K8s hoặc Compose; migration trong pipeline |

Chi tiết implementation order và link tới API spec / test cases: [implementation-guide.md](../senior-developer/implementation-guide.md).
