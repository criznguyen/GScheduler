# Test Cases — Job Scheduler & Event Bus (GScheduler)

**Phiên bản:** 1.0  
**Ngày:** 2025-03-15  
**Template:** [test-case.template.md](./test-case.template.md)  
**Nguồn:** [test-plan](./test-plan-job-scheduler-event-bus.md), [FRS](../ba/business/FRS-job-scheduler-event-bus.md), [API spec](../ba/technical/api-spec-job-scheduler.md)

---

## TC-001: Tạo job thành công (cron)

**Precondition**: API đang chạy; có token/API key hợp lệ; DB sẵn sàng.

**Steps**:
1. Gửi POST /api/v1/jobs với body hợp lệ: name, schedule.type = "cron", schedule.expression = "0 */5 * * * *", handler (type http, url, method), enabled = true.
2. Header: Authorization (hoặc X-API-Key), Content-Type: application/json.
3. Đọc response status và body.

**Expected**:
- HTTP 201.
- Body chứa id (UUID), name, schedule, handler, enabled = true, createdAt.
- Job xuất hiện trong GET /api/v1/jobs (hoặc GET /api/v1/jobs/:id).

**Links to**: FR-001, US-1.1, API spec POST /jobs.

---

## TC-002: Job được thực thi theo lịch và ghi run history

**Precondition**: Job đã tạo (cron hoặc interval gần với thời điểm hiện tại); Scheduler Worker đang chạy; DB có bảng job_runs.

**Steps**:
1. Tạo job qua API với schedule khiến job chạy trong vòng 1–2 phút (e.g. interval 60s hoặc cron phút tiếp theo).
2. Handler trỏ tới endpoint test (mock server) hoặc script trả success.
3. Chờ đến sau thời điểm chạy dự kiến (ví dụ 2 phút).
4. Gọi GET /api/v1/jobs/:id/runs.

**Expected**:
- Có ít nhất một run: status = success (hoặc running nếu vẫn đang chạy); startedAt, finishedAt (khi đã xong) có giá trị.
- Mock server (nếu dùng) nhận được request từ Worker.

**Links to**: FR-002, US-1.2, API spec GET /jobs/:id/runs.

---

## TC-003: Retry khi job thất bại

**Precondition**: Job đã tạo với retry (maxAttempts >= 2, backoff); Handler trả lỗi (HTTP 5xx hoặc timeout) trong 1–2 lần đầu, lần sau success (hoặc mock có thể điều khiển fail/success).

**Steps**:
1. Tạo job với retry.maxAttempts = 3, backoff = exponential (hoặc fixed).
2. Cấu hình handler để lần 1 và 2 fail, lần 3 success (hoặc tất cả fail để kiểm tra run cuối là failed).
3. Chờ Worker chạy và retry (theo interval/cron và backoff).
4. Gọi GET /api/v1/jobs/:id/runs và kiểm tra các run.

**Expected**:
- Có nhiều run (attempt 1, 2, 3); các run failed có status = failed và (tùy implementation) errorMessage; run cuối cùng (sau retry) là success hoặc failed tùy cấu hình mock.
- Khoảng thời gian giữa các retry tương ứng backoff (fixed hoặc tăng dần).

**Links to**: FR-003, US-1.3.

---

## TC-004: Publish event qua HTTP và xác nhận broker nhận

**Precondition**: Event Bus HTTP gateway (POST /api/v1/events/publish) đang bật; RabbitMQ đang chạy; có auth hợp lệ.

**Steps**:
1. Gửi POST /api/v1/events/publish với body: topic/routingKey (e.g. "test.topic"), payload (JSON object).
2. Header: Authorization (hoặc X-API-Key), Content-Type: application/json.
3. Đọc response.

**Expected**:
- HTTP 202 Accepted (hoặc 200 nếu spec quy định); body có messageId hoặc tương đương.
- (Integration) Kiểm tra RabbitMQ: message xuất hiện trong queue đã bind với routing key tương ứng (bằng tool hoặc consumer test).

**Links to**: FR-006, US-2.1, API spec Event Bus publish.

---

## TC-005: Consumer nhận event từ queue

**Precondition**: RabbitMQ có topic exchange và queue đã bind; Consumer (SDK hoặc script AMQP) đang chạy và subscribe queue đó.

**Steps**:
1. Publish một event (qua HTTP gateway hoặc SDK) với topic/routingKey mà consumer đã subscribe.
2. Chờ vài giây.
3. Kiểm tra consumer: đã nhận message, payload đúng, đã ack.

**Expected**:
- Consumer nhận đúng một message; payload khớp với event đã publish.
- Message không còn trong queue sau khi ack (hoặc queue length giảm).
- (Nếu test nack) Message vào DLQ hoặc requeue theo cấu hình.

**Links to**: FR-007, US-2.2, API spec Event Bus consumer/SDK.

---

## TC-006: Cập nhật và xóa job

**Precondition**: Đã có job tồn tại (tạo bằng TC-001 hoặc tương đương); có auth.

**Steps**:
1. Gọi PUT /api/v1/jobs/:id với thay đổi: ví dụ enabled = false hoặc schedule.expression mới.
2. Gọi GET /api/v1/jobs/:id — kiểm tra dữ liệu đã cập nhật.
3. Gọi DELETE /api/v1/jobs/:id.
4. Gọi GET /api/v1/jobs/:id.

**Expected**:
- PUT trả 200; GET sau PUT trả dữ liệu mới.
- DELETE trả 204; GET sau DELETE trả 404.
- Worker không còn thực thi job đã xóa (và không thực thi job đã disable nếu đã disable).

**Links to**: FR-004, US-1.1 (update/disable), API spec PUT/DELETE /jobs/:id.

---

## TC-007: Health endpoint trả trạng thái dependency

**Precondition**: API đang chạy; DB (và nếu có RabbitMQ check) có thể up hoặc down (có thể dùng env tắt DB để test).

**Steps**:
1. Gọi GET /api/v1/health (không cần auth nếu cấu hình public).
2. Khi DB up: đọc response.
3. (Tùy chọn) Khi DB down hoặc RabbitMQ down: đọc response.

**Expected**:
- Khi tất cả dependency ok: HTTP 200; body có status "ok" (hoặc tương đương); checks.db = ok.
- Khi DB (hoặc RabbitMQ) down: HTTP 503; status degraded/down; checks chỉ ra service lỗi.

**Links to**: FR-010, US-3.2, API spec GET /health.

---

## Tổng hợp

| TC     | Mô tả ngắn           | Loại test gợi ý |
|--------|-----------------------|------------------|
| TC-001 | Tạo job (cron)        | API              |
| TC-002 | Job chạy và ghi run   | Integration / E2E|
| TC-003 | Retry khi fail        | Integration / E2E|
| TC-004 | Publish event (HTTP)  | API / Integration|
| TC-005 | Consumer nhận event   | Integration / E2E|
| TC-006 | Update và delete job  | API              |
| TC-007 | Health endpoint       | API              |
