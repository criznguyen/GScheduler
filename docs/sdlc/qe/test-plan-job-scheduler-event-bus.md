# Test Plan — Job Scheduler & Event Bus (GScheduler)

**Phiên bản:** 1.0  
**Ngày:** 2025-03-15  
**Nguồn:** [API spec Job Scheduler](../ba/technical/api-spec-job-scheduler.md), [API spec Event Bus](../ba/technical/api-spec-event-bus.md), [FRS](../ba/business/FRS-job-scheduler-event-bus.md)

---

## 1. Phạm vi (Scope)

- **In scope**:
  - Job Scheduler API: CRUD jobs, list jobs, get job runs/history, health.
  - Job Scheduler Worker: thực thi job theo cron/interval, ghi run history, retry khi failed, overlap policy.
  - Event Bus: publish event (HTTP gateway hoặc SDK), consume event (SDK/AMQP); RabbitMQ connectivity.
  - Auth: API key/token cho các endpoint bảo vệ.
  - Health: endpoint health và (nếu có) dependency checks (DB, RabbitMQ).
- **Out of scope (MVP)**:
  - UI quản trị; multi-tenant; SLA chi tiết; load test quy mô lớn (có thể phase sau).

---

## 2. Loại test

| Loại | Mô tả | Công cụ / Ghi chú |
|------|--------|-------------------|
| **API tests** | Gọi REST API Job Scheduler (create, update, delete, list, get runs), kiểm tra response status và body. | Postman/Newman, REST client, hoặc automated script (e.g. Jest, pytest). |
| **Integration tests** | API + DB: tạo job qua API, kiểm tra DB có bản ghi; Worker đọc job, thực thi, kiểm tra job_runs. Event Bus: publish qua API/SDK, kiểm tra message có trong RabbitMQ / consumer nhận được. | Test env có DB + RabbitMQ; có thể dùng Testcontainers. |
| **E2E tests** | Luồng đầy đủ: đăng ký job → Worker chạy job → xem run history; Publish event → Consumer nhận và xử lý. | Staging hoặc test env; automation (Playwright cho UI nếu có, hoặc script gọi API + verify). |
| **Unit tests** | Logic nghiệp vụ trong API (validation, mapping), Worker (cron eval, retry, overlap). | Jest, pytest, go test, …; coverage ≥ 90% (theo SDLC). |

---

## 3. Môi trường

| Môi trường | Mục đích | Thành phần |
|------------|----------|------------|
| **Local / Dev** | Dev chạy unit test, integration test (local DB + RabbitMQ hoặc Testcontainers). | API, Worker, PostgreSQL/MySQL, RabbitMQ (container). |
| **CI** | Chạy unit + API + integration trên pipeline. | Build + test; DB và RabbitMQ spin-up (container/docker-compose). |
| **Staging / Test** | E2E, smoke, manual test. | Deploy API, Worker, DB, RabbitMQ; gần giống production. |

---

## 4. Entry criteria (Điều kiện bắt đầu test)

- API spec và FRS đã baseline.
- Code đã merge vào nhánh test (feature branch hoặc main); build thành công.
- Môi trường test có DB và RabbitMQ sẵn sàng (hoặc script khởi tạo).
- Test cases đã được review và approved (QE docs phase).

---

## 5. Exit criteria (Điều kiện kết thúc / sign-off)

- Tất cả test cases trong phạm vi MVP đã chạy; không còn P0/P1 defect mở.
- API tests: CRUD jobs, list, runs, health pass với auth đúng; negative cases (401, 404, 400) pass.
- Integration: Job tạo qua API được Worker thực thi và ghi run; retry khi fail hoạt động đúng; Event publish → consumer nhận được.
- Unit test coverage ≥ 90% cho code do team cam kết.
- Test execution và sign-off được ghi nhận (xem [test-execution-and-signoff.md](./test-execution-and-signoff.md)).

---

## 6. Tài liệu tham chiếu

- [Test cases](./test-cases-job-scheduler-event-bus.md) — TC-001 ~ TC-005+.
- [Test execution and sign-off](./test-execution-and-signoff.md) — cách chạy test, checklist sign-off.
