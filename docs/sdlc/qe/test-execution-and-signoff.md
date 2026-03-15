# Test Execution & Sign-off — Job Scheduler & Event Bus (GScheduler)

**Phiên bản:** 1.0  
**Ngày:** 2025-03-15  
**Nguồn:** [test-plan](./test-plan-job-scheduler-event-bus.md), [test cases](./test-cases-job-scheduler-event-bus.md)

---

## 1. Cách chạy test

### 1.1 Unit tests (Developer / CI)

- **Mục đích**: Logic nghiệp vụ (validation, cron eval, retry) trong API và Worker.
- **Cách chạy**: Trong repo, chạy test runner của project (e.g. `npm test`, `go test ./...`, `pytest`). Coverage report: `npm run test:coverage` hoặc tương đương.
- **Môi trường**: Không cần DB/RabbitMQ thật nếu đã mock; hoặc dùng in-memory/sqlite cho test nhanh.
- **Tiêu chí**: Tất cả unit test pass; coverage ≥ 90% (theo SDLC).

### 1.2 API tests

- **Mục đích**: Kiểm tra REST API Job Scheduler (CRUD jobs, list, runs, health) theo [API spec](../ba/technical/api-spec-job-scheduler.md).
- **Cách chạy**:
  - **Tự động**: Script/collection (Postman/Newman, Jest với supertest, pytest với requests) gọi endpoint với auth; assert status và body. Chạy sau khi API + DB đã start (local hoặc CI với docker-compose).
  - **Thủ công**: Postman/Insomnia — import collection (nếu có), set env (base URL, API key), chạy từng request.
- **Môi trường**: API đang chạy; DB đã migrate; biến env (DB_URL, API_KEY) đúng.
- **Test cases áp dụng**: TC-001, TC-006, TC-007 (và negative: 401 khi không auth, 404 khi job không tồn tại, 400 khi body invalid).

### 1.3 Integration tests

- **Mục đích**: API + DB + Worker; tạo job → Worker chạy → có run; Event Bus publish → message tới RabbitMQ / consumer nhận.
- **Cách chạy**:
  - Khởi động đầy đủ: API, Worker, DB, RabbitMQ (docker-compose hoặc K8s test namespace).
  - Chạy script/suite: tạo job (cron/interval gần), chờ Worker chạy, GET runs; publish event, chạy consumer test, verify message.
  - Có thể dùng Testcontainers trong CI để spin DB + RabbitMQ.
- **Môi trường**: Test env hoặc CI với docker-compose / Testcontainers.
- **Test cases áp dụng**: TC-002, TC-003, TC-004, TC-005.

### 1.4 E2E / Smoke (Staging)

- **Mục đích**: Luồng đầy đủ trên môi trường gần production.
- **Cách chạy**: Deploy staging; chạy E2E suite (hoặc smoke script) từ pipeline hoặc manual: đăng ký job → verify chạy → xem history; publish event → consumer nhận. Có thể kết hợp với health check.
- **Môi trường**: Staging (API, Worker, DB, RabbitMQ đã deploy).

---

## 2. Automation approach

- **Unit**: Luôn chạy trong CI trên mỗi commit/PR.
- **API**: Chạy trong CI khi có docker-compose (API + DB); có thể chạy sau build.
- **Integration**: Chạy trong CI với docker-compose (API, Worker, DB, RabbitMQ) hoặc chạy định kỳ trên branch (e.g. main) để tránh thời gian chạy dài.
- **E2E/Smoke**: Chạy sau deploy staging; có thể trigger từ pipeline deploy hoặc scheduled job.
- **Công cụ gợi ý**: Jest + supertest (Node), pytest + requests (Python), Go testing + httptest; Postman/Newman cho collection API; Testcontainers cho DB/RabbitMQ trong CI.

---

## 3. Sign-off checklist

Trước khi đóng phase QE (testing) và chuyển Deploy:

| # | Hạng mục | Trạng thái (Pass/Fail/N/A) | Ghi chú |
|---|----------|----------------------------|---------|
| 1 | Unit tests pass, coverage ≥ 90% | | |
| 2 | TC-001: Tạo job thành công | | |
| 3 | TC-002: Job chạy và ghi run history | | |
| 4 | TC-003: Retry khi job fail | | |
| 5 | TC-004: Publish event (HTTP) | | N/A nếu không có HTTP gateway |
| 6 | TC-005: Consumer nhận event | | |
| 7 | TC-006: Update và delete job | | |
| 8 | TC-007: Health endpoint | | |
| 9 | Negative: 401 không auth, 404 job không tồn tại, 400 validation | | |
| 10 | Không còn P0/P1 defect mở | | |

**Ký tên / Ghi nhận**:
- QE: ___________________ Ngày: __________
- Tech Lead (optional): ___________________ Ngày: __________

Sau khi sign-off, chuyển phase **Deploy** theo [release-and-monitor.md](../deploy/release-and-monitor.md).
