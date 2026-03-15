# Process Flows — Job Scheduler & Event Bus

**Phiên bản:** 1.0  
**Ngày:** 2025-03-15  
**Nguồn:** [FRS-job-scheduler-event-bus.md](./FRS-job-scheduler-event-bus.md)

---

## 1. Luồng: Đăng ký và chạy job

**Mục đích**: Developer đăng ký job (cron/interval), Scheduler thực thi đúng lịch và ghi nhận kết quả.

```
[Developer/Service]          [API]                [Store]              [Scheduler Worker]
       |                        |                      |                         |
       |-- POST /jobs --------->|                      |                         |
       |    (cron/interval,      |-- validate -------->|                         |
       |     handler)            |-- persist job ------>|                         |
       |<-- 201 + jobId --------|                      |                         |
       |                        |                      |                         |
       |                        |                      |<--- poll/load jobs -----|
       |                        |                      |------------------------>| (nhận diện job mới)
       |                        |                      |                         |
       |                        |                      |     [Đến giờ chạy]      |
       |                        |                      |                         |
       |                        |                      |<--- start run -----------| (ghi run: running)
       |                        |                      |                         |
       |                        |                      |     [Gọi handler]        |
       |                        |                      |                         |
       |                        |                      |<--- end run -------------| (success/failed, retry nếu cần)
       |                        |                      |                         |
```

**Tóm tắt bước**:
1. **Đăng ký**: Client gửi POST /jobs với cron hoặc interval, handler → API validate, lưu job → trả jobId.
2. **Nhận diện**: Scheduler Worker định kỳ load danh sách job từ store, cập nhật lịch.
3. **Thực thi**: Khi đến thời điểm, Worker ghi run (running) → gọi handler → ghi kết quả (success/failed).
4. **Retry**: Nếu failed và còn retry, Worker lên lịch chạy lại theo backoff (FR-003).

---

## 2. Luồng: Publish event và consume

**Mục đích**: Producer gửi event lên RabbitMQ theo topic; Consumer đăng ký queue và nhận message để xử lý.

```
[Producer Service]       [HTTP API / SDK]        [RabbitMQ]              [Consumer Service]
       |                        |                     |                          |
       |-- publish(topic,       |                     |                          |
       |    payload) ---------->|                     |                          |
       |                        |-- send to exchange->| (topic exchange)         |
       |                        |    + routing key    |-- route to queue -------->| (queue bind)
       |<-- ack/confirm --------|                     |                          |
       |                        |                     |                          |
       |                        |                     |    [Message in queue]   |
       |                        |                     |------------------------>| deliver message
       |                        |                     |<--- ack / nack ---------| (consumer xử lý)
       |                        |                     |  (nack -> DLQ nếu cấu hình)
```

**Tóm tắt bước**:
1. **Publish**: Producer gọi API hoặc SDK publish(eventType/topic, payload) → gateway/SDK gửi message tới RabbitMQ exchange + routing key → broker ack → producer nhận xác nhận.
2. **Định tuyến**: RabbitMQ (topic exchange) route message tới các queue đã bind với routing key khớp pattern.
3. **Consume**: Consumer (SDK/AMQP) đã subscribe queue → nhận message → xử lý → ack; hoặc nack để requeue/DLQ.

---

## 3. Luồng: Giám sát job (monitor jobs)

**Mục đích**: DevOps/Developer xem danh sách job, trạng thái, và lịch sử các lần chạy để giám sát và xử lý sự cố.

```
[DevOps/Developer]           [API]                  [Store]
       |                        |                      |
       |-- GET /jobs ---------->|                      |
       |    (filter, page)      |-- query jobs ------->|
       |<-- 200 list + status --|                      |
       |                        |                      |
       |-- GET /jobs/:id/runs ->|                      |
       |                        |-- query runs ------->|
       |<-- 200 runs (time,     |                      |
       |    status, error) -----|                      |
       |                        |                      |
       |-- GET /health -------->| (optional)          |
       |<-- 200 + deps status --|                      |
```

**Tóm tắt bước**:
1. **List jobs**: GET /jobs (có thể filter theo enabled/disabled, paginate) → API query store → trả danh sách job và trạng thái.
2. **Lịch sử chạy**: GET /jobs/:id/runs → API query runs của job → trả các lần chạy (start/end, status, error message).
3. **Health**: GET /health → kiểm tra service + DB + (tùy chọn) RabbitMQ → trả trạng thái để monitoring/alert.

---

## Các luồng phụ liên quan

- **Cập nhật/xóa job**: PUT /jobs/:id, DELETE /jobs/:id — flow tương tự FRS FR-004.
- **Retry nội bộ**: Sau khi run failed, Scheduler Worker tự lên lịch retry (FR-003), không cần API bổ sung từ client.
- **Cấu hình RabbitMQ**: Vận hành chạy script/docs một lần hoặc khi mở rộng (FR-008); không nằm trong luồng runtime thường ngày.
