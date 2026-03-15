# Epic: Job Scheduler & Event Bus — Service dùng chung

**Liên kết PRD:** [PRD-job-scheduler-event-bus.md](./PRD-job-scheduler-event-bus.md)

---

## Problem

- Nhiều service cần chạy tác vụ nền (cron) nhưng không có nền tảng chung → trùng lặp, khó vận hành.
- Các service cần giao tiếp bất đồng bộ (event-driven) qua Publish/Subscribe, triển khai thống nhất trên RabbitMQ.

## Success Metrics

- Số job chạy đúng lịch, tỷ lệ thành công.
- Số event publish/subscribe thành công; latency chấp nhận được.
- Thời gian onboarding service mới vào Scheduler & Event Bus.

## Priority

**Must have** cho MVP: Job Scheduler (đăng ký, lên lịch, chạy, retry) và Event Bus (publish, subscribe với RabbitMQ).

---

# User Stories

---

## Capability 1: Job Scheduler

### US-1.1 Đăng ký job theo lịch (cron / interval)

**As a** developer tích hợp service với nền tảng chung,  
**I want** đăng ký một job với biểu thức cron hoặc interval (ví dụ mỗi 5 phút),  
**so that** job được thực thi tự động theo lịch đã cấu hình.

**Acceptance criteria:**

- [ ] Có API hoặc cơ chế (config/code) để tạo job với: tên, cron expression **hoặc** interval (ví dụ `every 5m`).
- [ ] Job có thể gắn với handler/callback (URL, function name, script tùy thiết kế).
- [ ] Sau khi đăng ký, job xuất hiện trong danh sách và được scheduler nhận diện.
- [ ] Có thể cập nhật hoặc vô hiệu hóa (disable) job.

**Priority:** Must have

---

### US-1.2 Thực thi job theo lịch

**As a** hệ thống (scheduler worker),  
**I want** thực thi các job đã đến hạn theo lịch,  
**so that** tác vụ nền được chạy đúng thời điểm.

**Acceptance criteria:**

- [ ] Scheduler đánh giá cron/interval và trigger job đúng thời điểm.
- [ ] Mỗi lần chạy có thể ghi nhận: start time, end time, status (running/success/failed).
- [ ] Tránh chồng lấn: nếu job đang chạy mà đến lịch lần tiếp theo, có chính sách (skip / queue / parallel) rõ ràng.

**Priority:** Must have

---

### US-1.3 Retry khi job thất bại

**As a** developer / vận hành,  
**I want** job khi thất bại được retry với số lần và backoff cấu hình được,  
**so that** lỗi tạm thời không làm mất job.

**Acceptance criteria:**

- [ ] Cấu hình được: số lần retry tối đa, chiến lược backoff (fixed / exponential).
- [ ] Sau khi retry hết vẫn thất bại thì đánh dấu failed và (tùy chọn) ghi log/alert.

**Priority:** Must have

---

### US-1.4 Xem trạng thái và lịch sử job

**As a** developer hoặc DevOps,  
**I want** xem trạng thái job (enabled/disabled) và lịch sử các lần chạy (thành công/thất bại),  
**so that** tôi có thể giám sát và xử lý sự cố.

**Acceptance criteria:**

- [ ] Có cách (API hoặc UI đơn giản) xem danh sách job và trạng thái.
- [ ] Với mỗi job, xem được các lần chạy gần nhất: thời gian, kết quả (success/failed), thông báo lỗi nếu có.

**Priority:** Should have

---

## Capability 2: Event Bus (RabbitMQ — Publish/Subscribe)

### US-2.1 Publish event lên Event Bus

**As a** service (producer),  
**I want** gửi (publish) event/message lên Event Bus với topic hoặc routing key,  
**so that** các service khác đăng ký topic đó có thể nhận và xử lý.

**Acceptance criteria:**

- [ ] Có API hoặc SDK để publish message tới RabbitMQ (exchange + routing key).
- [ ] Payload có thể là JSON (hoặc format thống nhất); có thể mở rộng schema sau.
- [ ] Producer nhận xác nhận (ack) khi message đã được broker nhận.

**Priority:** Must have

---

### US-2.2 Subscribe và nhận event (consumer)

**As a** service (consumer),  
**I want** đăng ký (subscribe) một topic hoặc queue để nhận event,  
**so that** tôi xử lý event bất đồng bộ khi có message.

**Acceptance criteria:**

- [ ] Consumer đăng ký theo topic (routing key pattern) hoặc queue cụ thể.
- [ ] Khi có message, consumer nhận được payload và xử lý; có cơ chế ack/nack để đảm bảo độ tin cậy.
- [ ] (Tùy chọn) Dead-letter queue cho message lỗi hoặc không xử lý được.

**Priority:** Must have

---

### US-2.3 Cấu hình Exchange / Queue (topic-based)

**As a** vận hành hoặc kiến trúc hệ thống,  
**I want** Event Bus sử dụng topic exchange (và có thể fanout/direct) với queue bền vững,  
**so that** message được định tuyến đúng và không mất khi broker restart.

**Acceptance criteria:**

- [ ] Cấu hình RabbitMQ: ít nhất topic exchange, queue durable, message persistent (theo best practice).
- [ ] Tài liệu hoặc script mô tả cách tạo exchange, queue, binding để các team có thể tự thiết lập môi trường.

**Priority:** Must have

---

## Capability 3: Vận hành & Tích hợp (cross-cutting)

### US-3.1 Xác thực và phân quyền cơ bản (API / quản lý job)

**As a** vận hành,  
**I want** API quản lý job và (nếu có) quản lý Event Bus cần xác thực (auth),  
**so that** chỉ service/người được phép mới gọi được.

**Acceptance criteria:**

- [ ] API quản lý job (tạo/sửa/xóa, xem trạng thái) yêu cầu token/API key hoặc auth tương đương.
- [ ] (Tùy chọn) Phân quyền đơn giản (ví dụ read-only vs admin).

**Priority:** Should have

---

### US-3.2 Health check & monitoring cơ bản

**As a** DevOps,  
**I want** biết Job Scheduler và kết nối RabbitMQ đang hoạt động (health),  
**so that** có thể giám sát và cảnh báo sớm.

**Acceptance criteria:**

- [ ] Endpoint health check cho service Job Scheduler (và nếu có, trạng thái kết nối RabbitMQ).
- [ ] (Tùy chọn) Metrics cơ bản: số job chạy, số message publish/subscribe.

**Priority:** Should have

---

## Acceptance Criteria (Epic-level)

- [ ] Job Scheduler: đăng ký, lên lịch (cron/interval), thực thi, retry, xem trạng thái/lịch sử.
- [ ] Event Bus: publish event, subscribe theo topic/queue, RabbitMQ topic exchange, ack/nack.
- [ ] API (hoặc cơ chế tương đương) để tích hợp từ các service; có auth cơ bản và health check.

## Dependencies & Risks

- **Phụ thuộc:** RabbitMQ cluster/instance; hạ tầng mạng cho các service.
- **Rủi ro:** Single point of failure RabbitMQ → giảm thiểu bằng cluster/mirroring (chi tiết ở phase Kiến trúc).

---

## Handoff

- **Output PO:** PRD + Epic & User stories (tài liệu này).
- **Chuyển tiếp:** Business BA → FRS, process flows tại `docs/sdlc/ba/business/`.
