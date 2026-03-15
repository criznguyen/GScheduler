# FRS: Job Scheduler & Event Bus — Yêu cầu chức năng

**Phiên bản:** 1.0  
**Ngày:** 2025-03-15  
**Nguồn:** [PRD-job-scheduler-event-bus.md](../po/PRD-job-scheduler-event-bus.md), [epic-job-scheduler-event-bus.md](../po/epic-job-scheduler-event-bus.md)

---

## 1. Job Scheduler

### FR-001: Đăng ký job (cron / interval)

**Mô tả**: Hệ thống cho phép đăng ký job với biểu thức cron hoặc interval (ví dụ mỗi 5 phút). Job có tên, handler/callback (URL, tên function hoặc script tùy thiết kế), và có thể cập nhật hoặc vô hiệu hóa.

**Kích hoạt**: Developer hoặc service gọi API (hoặc cơ chế config/code) để tạo job.

**Luồng**:
1. Client gửi yêu cầu tạo job (tên, cron expression hoặc interval, handler).
2. Hệ thống validate và lưu job vào store.
3. Scheduler nhận diện job mới và đưa vào lịch đánh giá.
4. Trả về xác nhận và ID job.

**Kết quả**: Job xuất hiện trong danh sách, được scheduler nhận diện; có thể cập nhật hoặc disable.

**Ràng buộc**: Cron/interval phải hợp lệ; tên job unique trong phạm vi (nếu áp dụng).

---

### FR-002: Lên lịch và kích hoạt thực thi job

**Mô tả**: Scheduler đánh giá cron/interval và trigger job đúng thời điểm. Mỗi lần chạy ghi nhận start time, end time, status (running/success/failed). Có chính sách rõ ràng khi job đang chạy mà đến lịch lần tiếp (skip / queue / parallel).

**Kích hoạt**: Đến thời điểm theo cron/interval đã cấu hình.

**Luồng**:
1. Scheduler đánh giá lịch (cron/interval) theo chu kỳ.
2. Nếu job đến hạn và chưa bị disable: kiểm tra chính sách chồng lấn (skip/queue/parallel).
3. Ghi nhận run: start time, status = running.
4. Gọi handler thực thi job.
5. Cập nhật end time, status (success/failed).

**Kết quả**: Job chạy đúng thời điểm; mỗi lần chạy có bản ghi lịch sử.

**Ràng buộc**: Chính sách chồng lấn phải được cấu hình và tài liệu hóa.

---

### FR-003: Retry khi job thất bại

**Mô tả**: Khi job thất bại, hệ thống retry với số lần và chiến lược backoff (fixed hoặc exponential) cấu hình được. Sau khi retry hết vẫn thất bại thì đánh dấu failed và (tùy chọn) ghi log/alert.

**Kích hoạt**: Job kết thúc với status failed.

**Luồng**:
1. Job run kết thúc failed.
2. Kiểm tra số lần retry còn lại và cấu hình backoff.
3. Nếu còn retry: lên lịch chạy lại sau khoảng backoff; ghi nhận attempt.
4. Nếu hết retry: đánh dấu run là failed cuối cùng; (tùy chọn) log/alert.

**Kết quả**: Lỗi tạm thời được xử lý bằng retry; lỗi dai dẳng được đánh dấu và có thể giám sát.

**Ràng buộc**: Số lần retry tối đa và backoff phải cấu hình được.

---

### FR-004: Cập nhật và xóa job

**Mô tả**: Cho phép cập nhật thông tin job (cron/interval, handler, enabled/disabled) và xóa job. Sau khi xóa, job không còn được thực thi.

**Kích hoạt**: Client gọi API update/delete với job ID.

**Luồng**:
1. Client gửi yêu cầu update hoặc delete.
2. Hệ thống xác thực và tìm job theo ID.
3. Update: validate và lưu thay đổi; Scheduler cập nhật lịch.
4. Delete: đánh dấu xóa hoặc xóa khỏi store; Scheduler bỏ job khỏi lịch.
5. Trả về xác nhận.

**Kết quả**: Job được cập nhật hoặc không còn trong hệ thống.

**Ràng buộc**: Chỉ job tồn tại mới update/delete được; auth áp dụng theo FR-009.

---

### FR-005: Xem danh sách job và trạng thái

**Mô tả**: Có API (hoặc UI đơn giản) để xem danh sách job, trạng thái (enabled/disabled), và với mỗi job có thể xem các lần chạy gần nhất: thời gian, kết quả (success/failed), thông báo lỗi nếu có.

**Kích hoạt**: Developer hoặc DevOps gọi API list jobs / get job runs (history).

**Luồng**:
1. Client gọi API list jobs (có thể filter, paginate).
2. Hệ thống trả về danh sách job kèm trạng thái.
3. Client có thể gọi API get job runs/history cho một job.
4. Hệ thống trả về các lần chạy: start/end time, status, error message (nếu có).

**Kết quả**: Người dùng có thể giám sát và xử lý sự cố.

**Ràng buộc**: Phân quyền theo FR-009; dữ liệu lịch sử có thể giới hạn (ví dụ N runs gần nhất).

---

## 2. Event Bus (RabbitMQ)

### FR-006: Publish event lên Event Bus

**Mô tả**: Service (producer) có thể gửi event/message lên Event Bus qua API hoặc SDK, với exchange và routing key (topic). Payload JSON (hoặc format thống nhất). Producer nhận xác nhận khi message đã được broker nhận.

**Kích hoạt**: Service cần gửi event (ví dụ domain event) tới các consumer đăng ký topic.

**Luồng**:
1. Producer gọi API publish hoặc SDK (publish exchange + routing key + payload).
2. GScheduler/Event Bus gateway (nếu có) hoặc SDK gửi message tới RabbitMQ.
3. RabbitMQ xác nhận (ack) khi message được broker nhận.
4. Trả về kết quả cho producer (success/error).

**Kết quả**: Message được đưa vào exchange và định tuyến theo routing key; producer có xác nhận.

**Ràng buộc**: Payload size và format theo contract (có thể mở rộng schema sau); auth nếu publish qua HTTP gateway (FR-009).

---

### FR-007: Subscribe và nhận event (consumer)

**Mô tả**: Service (consumer) đăng ký topic (routing key pattern) hoặc queue cụ thể để nhận event. Khi có message, consumer nhận payload và xử lý; có cơ chế ack/nack để đảm bảo độ tin cậy. (Tùy chọn) Dead-letter queue cho message lỗi.

**Kích hoạt**: Message được routing tới queue mà consumer đã bind.

**Luồng**:
1. Consumer đăng ký queue (bind với exchange + routing key pattern) — qua SDK hoặc cấu hình AMQP.
2. RabbitMQ gửi message tới consumer.
3. Consumer xử lý và ack; hoặc nack (reject) để message vào DLQ hoặc requeue theo cấu hình.
4. (Tùy chọn) Message không xử lý được chuyển vào DLQ.

**Kết quả**: Event được xử lý bất đồng bộ; độ tin cậy qua ack/nack và DLQ.

**Ràng buộc**: Consumer triển khai qua SDK/AMQP; tài liệu hóa pattern subscribe.

---

### FR-008: Cấu hình RabbitMQ (Exchange / Queue topic-based)

**Mô tả**: Event Bus sử dụng ít nhất topic exchange; queue durable, message persistent. Có tài liệu hoặc script mô tả cách tạo exchange, queue, binding để các team có thể tự thiết lập môi trường.

**Kích hoạt**: Triển khai hoặc mở rộng môi trường Event Bus.

**Luồng**:
1. Vận hành/DevOps chạy script hoặc công cụ cấu hình RabbitMQ.
2. Tạo topic exchange (và tùy chọn fanout/direct).
3. Tạo queue durable; binding queue — exchange với routing key (pattern).
4. Cấu hình message persistence theo best practice.
5. Tài liệu hóa trong docs/sdlc hoặc runbook.

**Kết quả**: RabbitMQ sẵn sàng cho publish/subscribe; queue không mất khi broker restart.

**Ràng buộc**: Tuân thủ best practice RabbitMQ (durable, persistent).

---

## 3. Cross-cutting

### FR-009: Xác thực và phân quyền API (Job Scheduler / Event Bus gateway)

**Mô tả**: API quản lý job (tạo/sửa/xóa, xem trạng thái) và (nếu có) API publish event yêu cầu xác thực (token/API key hoặc tương đương). (Tùy chọn) Phân quyền đơn giản (read-only vs admin).

**Kích hoạt**: Mọi request tới API quản lý job hoặc publish qua HTTP.

**Luồng**:
1. Client gửi request kèm token/API key (header hoặc query).
2. API xác thực token/key.
3. Nếu có phân quyền: kiểm tra quyền (ví dụ chỉ admin được delete).
4. Cho phép hoặc từ chối (401/403).

**Kết quả**: Chỉ service/người được phép mới gọi được API.

**Ràng buộc**: Auth mechanism phải tài liệu hóa; bảo mật token/key.

---

### FR-010: Health check và monitoring cơ bản

**Mô tả**: Endpoint health check cho Job Scheduler service; (tùy chọn) trạng thái kết nối RabbitMQ. (Tùy chọn) Metrics cơ bản: số job chạy, số message publish/subscribe.

**Kích hoạt**: DevOps hoặc orchestrator (K8s, load balancer) gọi health endpoint định kỳ.

**Luồng**:
1. Client gọi GET /health (hoặc tương đương).
2. Service kiểm tra: ứng dụng up, (nếu có) kết nối DB, kết nối RabbitMQ.
3. Trả về 200 + trạng thái từng dependency; hoặc 503 nếu unhealthy.
4. (Tùy chọn) Metrics endpoint hoặc export metrics (Prometheus format).

**Kết quả**: Có thể giám sát và cảnh báo sớm khi service hoặc dependency lỗi.

**Ràng buộc**: Health endpoint không yêu cầu auth nặng (có thể public cho LB); metrics có thể bảo vệ.

---

## Tổng hợp traceability

| FR     | Capability        | Epic / User Story   |
|--------|-------------------|---------------------|
| FR-001 | Job Scheduler     | US-1.1              |
| FR-002 | Job Scheduler     | US-1.2              |
| FR-003 | Job Scheduler     | US-1.3              |
| FR-004 | Job Scheduler     | US-1.1 (update/disable) |
| FR-005 | Job Scheduler     | US-1.4              |
| FR-006 | Event Bus         | US-2.1              |
| FR-007 | Event Bus         | US-2.2              |
| FR-008 | Event Bus         | US-2.3              |
| FR-009 | Cross-cutting     | US-3.1              |
| FR-010 | Cross-cutting     | US-3.2              |
