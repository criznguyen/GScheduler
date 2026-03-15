# Implementation Guide — Job Scheduler & Event Bus (GScheduler)

**Phiên bản:** 1.0  
**Ngày:** 2025-03-15  
**Vai trò:** Senior Developer  
**Tham chiếu:** [Tech Lead — tech-stack-and-decisions.md](../tech-lead/tech-stack-and-decisions.md), [API spec Job Scheduler](../../ba/technical/api-spec-job-scheduler.md), [API spec Event Bus](../../ba/technical/api-spec-event-bus.md), [Test cases](../../qe/test-cases-job-scheduler-event-bus.md)

---

## 1. Thứ tự triển khai (high-level)

1. **Scheduler API** — trước (CRUD jobs, list, runs, health; auth).
2. **Job store (DB)** — schema + migrations; dùng chung cho API và Worker.
3. **Scheduler Worker** — poll jobs, cron/interval, execute handler, ghi run, retry.
4. **Event Bus** — HTTP gateway (optional) publish + SDK (publish & subscribe).

Lý do: API cho phép đăng ký job và xem trạng thái ngay; Worker cần DB và API spec ổn định; Event Bus có thể tích hợp sau khi Scheduler đã chạy ổn.

---

## 2. Giai đoạn 1 — Scheduler API

- **Đọc**: [api-spec-job-scheduler.md](../../ba/technical/api-spec-job-scheduler.md).
- **Tasks**:
  - Khởi tạo project (theo tech stack Tech Lead); routing `/api/v1/jobs`, `/api/v1/health`.
  - Implement POST/GET/PUT/DELETE jobs; GET jobs/:id/runs (với pagination, filter status).
  - Validation body (schedule type, cron expression, interval, handler); trả 400 khi invalid.
  - Auth middleware (X-API-Key hoặc Bearer); trả 401/403 khi thiếu hoặc invalid.
  - Health: GET /health — check DB (và optional RabbitMQ); trả 200 hoặc 503.
- **DB**: Thiết kế bảng `jobs`, `job_runs` theo [tech-stack-and-decisions.md](../tech-lead/tech-stack-and-decisions.md); viết migrations; repository layer (create, update, delete, list, getRuns).
- **Test**: Unit test cho validation, repository, controller; API test (TC-001, TC-006, TC-007) — xem [test-cases-job-scheduler-event-bus.md](../../qe/test-cases-job-scheduler-event-bus.md). Coverage ≥ 90%.

---

## 3. Giai đoạn 2 — Scheduler Worker

- **Đọc**: [ADR-002](../../architecture/ADR-002-job-scheduler-architecture.md), API spec (schedule types, handler types).
- **Tasks**:
  - Process riêng (hoặc container riêng): kết nối DB, không expose HTTP (hoặc chỉ metrics).
  - Job loader: định kỳ (e.g. mỗi 30s) load danh sách job enabled từ DB.
  - Cron/interval evaluation: với mỗi job, tính next run; nếu current time >= next run → đưa vào queue thực thi (trong process hoặc in-memory).
  - Overlap policy: nếu job đang chạy và overlap = skip → bỏ qua lần này; queue/parallel theo spec.
  - Execution: gọi handler (HTTP callback với method/url; timeout); ghi run start → gọi handler → ghi run end (success/failed), error_message.
  - Retry: khi run failed, nếu còn retry — lên lịch chạy lại sau backoff (fixed hoặc exponential); tăng attempt.
  - Lock: nếu chạy nhiều instance Worker, dùng advisory lock (DB) hoặc leader election để mỗi job chỉ chạy trên một instance.
- **Test**: Unit test cron/interval logic, retry/backoff; integration test TC-002, TC-003 (job chạy, ghi run, retry). Coverage ≥ 90%.

---

## 4. Giai đoạn 3 — Event Bus (HTTP gateway + SDK)

- **Đọc**: [api-spec-event-bus.md](../../ba/technical/api-spec-event-bus.md).
- **HTTP gateway (optional)**:
  - POST /api/v1/events/publish — nhận body (topic, routingKey, payload); kết nối RabbitMQ, publish với confirm; trả 202 + messageId.
  - Auth: dùng chung middleware API Key/Bearer.
- **SDK (client lib)**:
  - Publish: connect AMQP, publish to exchange + routing key, optional confirm.
  - Subscribe: connect AMQP, ensure queue + binding, consume, gọi handler với payload; ack/nack.
  - Docs: README, connection config (env), example publish và subscribe.
- **Test**: TC-004 (publish qua HTTP), TC-005 (consumer nhận event); integration với RabbitMQ (container trong CI).

---

## 5. Liên kết test cases

| Test case | Giai đoạn | Ghi chú |
|-----------|-----------|--------|
| TC-001 Tạo job | 1 – API | POST /jobs, validation |
| TC-002 Job chạy và run history | 2 – Worker | Integration với API + DB |
| TC-003 Retry khi fail | 2 – Worker | Handler mock fail/success |
| TC-004 Publish event (HTTP) | 3 – Event Bus | POST /events/publish |
| TC-005 Consumer nhận event | 3 – Event Bus | SDK subscribe + publish |
| TC-006 Update/delete job | 1 – API | PUT, DELETE, GET 404 |
| TC-007 Health | 1 – API | GET /health, DB down → 503 |

---

## 6. Checklist trước khi handoff QE

- [ ] API spec Job Scheduler đủ endpoint và behavior đúng FRS.
- [ ] Worker thực thi job đúng lịch, ghi run, retry và overlap policy hoạt động.
- [ ] Event Bus publish (và consumer qua SDK) hoạt động với RabbitMQ.
- [ ] Unit test coverage ≥ 90% (API + Worker core logic).
- [ ] Migration chạy được trên env test; không commit secret (DB, RabbitMQ, API key).
- [ ] Tài liệu: README run local (docker-compose), env vars, (optional) OpenAPI export.

Sau khi Dev hoàn thành, QE chạy test theo [test-plan](../../qe/test-plan-job-scheduler-event-bus.md) và [test-execution-and-signoff](../../qe/test-execution-and-signoff.md).
