# Container Diagram — GScheduler

**Phiên bản:** 1.0  
**Ngày:** 2025-03-15  
**Tham chiếu:** [system-context.md](./system-context.md), [ADR-002](./ADR-002-job-scheduler-architecture.md)

---

## C4 Level 2 — Containers

Các container (ứng dụng deploy được) trong hệ thống GScheduler:

```
+----------------------------------------------------------------------------------------------------------+
|  GScheduler (System)                                                                                     |
|                                                                                                          |
|  +------------------------+     +------------------------+     +------------------------+                |
|  |  Scheduler API         |     |  Scheduler Worker      |     |  Event Bus SDK /       |                |
|  |  (REST API)            |     |  (process/container    |     |  Client lib            |                |
|  |                        |     |   riêng)               |     |  (nhúng vào service    |                |
|  |  - CRUD jobs           |     |  - Poll/load jobs      |     |   khác, không chạy    |                |
|  |  - List jobs, runs     |     |  - Cron/interval eval  |     |   standalone)         |                |
|  |  - Health              |     |  - Execute handler     |     |  - Publish (HTTP/AMQP)|                |
|  |  - (Optional) Publish  |     |  - Write run history   |     |  - Subscribe (AMQP)   |                |
|  |    event HTTP          |     |  - Retry logic         |     |                        |                |
|  +----------+-------------+     +------------+-----------+     +-------------+----------+                |
|             |                               |                                   |                      |
|             | read/write                    | read jobs, write runs                | AMQP / HTTP          |
|             v                               v                                   v                      |
|  +------------------------+     +------------------------+     +----------------------------------------+ |
|  |  Job Store (DB)        |     |  Job Store (DB)        |     |  RabbitMQ                              | |
|  |  PostgreSQL / MySQL    |     |  (shared)              |     |  - Topic exchange                      | |
|  |  - jobs                |     |                        |     |  - Queues (durable)                    | |
|  |  - job_runs            |     |                        |     |  - Bindings                            | |
|  +------------------------+     +------------------------+     +----------------------------------------+ |
|                                                                                                          |
+----------------------------------------------------------------------------------------------------------+
```

---

## Mô tả container

| Container | Trách nhiệm | Giao tiếp |
|-----------|-------------|-----------|
| **Scheduler API** | REST API: tạo/sửa/xóa job, list jobs, get job runs/history, health. (Tùy chọn) HTTP endpoint publish event. Auth (token/API key). | Client (HTTP); Job Store DB (read/write); có thể gửi message RabbitMQ nếu có HTTP publish. |
| **Scheduler Worker** | Định kỳ load jobs từ DB; đánh giá cron/interval; ghi run (start/end/status); gọi handler (HTTP/script); retry khi failed. Có thể nhiều instance + lock. | Job Store DB (read jobs, write job_runs); Handler (HTTP callback hoặc script). |
| **Event Bus SDK / Client** | Thư viện nhúng vào các service: publish event (gọi API hoặc AMQP), subscribe queue (AMQP). Không chạy standalone. | RabbitMQ (AMQP); (nếu publish qua HTTP) Scheduler API. |
| **Job Store (DB)** | Lưu job definition (cron/interval, handler, enabled, retry config) và job_runs (start, end, status, error). | Scheduler API, Scheduler Worker. |
| **RabbitMQ** | Message broker: topic exchange, durable queues, routing by key; ack/nack; (tùy chọn) DLQ. | Scheduler API (nếu gateway publish); Các service (Producer/Consumer qua SDK hoặc AMQP). |

---

## Luồng tóm tắt

1. **Job**: Client → **Scheduler API** → DB (jobs). **Scheduler Worker** đọc DB → đánh giá lịch → thực thi → ghi **job_runs** vào DB.
2. **Event**: Producer (trong service khác) dùng **SDK** → **RabbitMQ**. Consumer (trong service khác) dùng **SDK/AMQP** → subscribe queue ← **RabbitMQ**.
3. **Monitor**: Client → **Scheduler API** (GET /jobs, GET /jobs/:id/runs, GET /health) → DB.
