# PRD: Hệ thống Service dùng chung — Job Scheduler & Event Bus

**Phiên bản:** 1.0  
**Ngày:** 2025-03-15  
**Trạng thái:** Draft  
**Khách hàng / Stakeholder:** Khách hàng cần phát triển hệ thống service dùng chung

---

## 1. Tổng quan

### 1.1 Mục đích

Xây dựng **hệ thống service dùng chung** gồm hai thành phần chính:

| Thành phần | Mô tả |
|------------|--------|
| **Job Scheduler** | Xử lý các tác vụ nền (cron jobs): lên lịch, chạy định kỳ, retry, theo dõi trạng thái. |
| **Event Bus** | Nền tảng giao tiếp giữa các service thông qua cơ chế **Publish/Subscribe**, triển khai trên **RabbitMQ**. |

### 1.2 Phạm vi (Scope)

- **In scope**
  - Job Scheduler: định nghĩa job, lên lịch (cron/interval), thực thi, retry, monitoring cơ bản.
  - Event Bus: publish event, subscribe topic/queue, tích hợp RabbitMQ (exchanges, queues, routing).
  - API/CLI hoặc giao diện quản lý cơ bản (tùy quyết định kiến trúc).
- **Out of scope (phiên bản 1)**
  - UI quản trị phức tạp (có thể làm sau).
  - Multi-tenant, billing, SLA chi tiết (có thể mở rộng sau).

### 1.3 Đối tượng sử dụng

- **Developer / Team backend**: đăng ký job, publish/subscribe event từ các service.
- **DevOps / Vận hành**: theo dõi job, queue, xử lý sự cố.
- **Hệ thống (services khác)**: gọi Job Scheduler và Event Bus qua API hoặc SDK.

---

## 2. Mục tiêu kinh doanh & Thành công

### 2.1 Vấn đề cần giải quyết

- Các service cần chạy tác vụ nền (dọn dẹp, sync, báo cáo…) nhưng không muốn mỗi service tự triển khai scheduler.
- Các service cần giao tiếp bất đồng bộ, tách rời (decouple) thông qua event; tránh gọi API trực tiếp giữa service.

### 2.2 Lợi ích kỳ vọng

- **Tái sử dụng**: Một nền tảng chung cho cron jobs và event-driven communication.
- **Đồng nhất**: Cùng một cách khai báo job, cùng một mô hình publish/subscribe.
- **Giảm chi phí vận hành**: Tập trung monitoring, cấu hình, scaling tại một hệ thống.

### 2.3 Success Metrics (đề xuất)

- Số job được đăng ký và chạy thành công theo lịch.
- Số event được publish/subscribe thành công; độ trễ trung bình chấp nhận được.
- Thời gian triển khai tích hợp (onboarding) một service mới vào Job Scheduler & Event Bus.

---

## 3. Yêu cầu chức năng (High-level)

### 3.1 Job Scheduler

- Cho phép **đăng ký job** với biểu thức cron hoặc interval.
- **Thực thi job** theo lịch (trên worker/pool).
- **Retry** khi thất bại (cấu hình số lần, backoff).
- **Trạng thái job**: pending, running, success, failed; có thể xem lịch sử/lần chạy.
- (Tùy chọn) API hoặc dashboard đơn giản để tạo/sửa/xóa job.

### 3.2 Event Bus (RabbitMQ — Publish/Subscribe)

- **Publish**: Service gửi event (message) lên RabbitMQ (exchange + routing key).
- **Subscribe**: Service đăng ký consumer theo topic/queue, nhận và xử lý message.
- Hỗ trợ **pattern**: topic exchange (routing by key), có thể mở rộng fanout/direct.
- **Độ tin cậy**: ack/nack, dead-letter queue (DLQ) cho message lỗi (có thể làm ở phase sau).
- (Tùy chọn) Schema/contract cho event (tên event, payload) để các service đồng bộ.

---

## 4. Ràng buộc & Giả định

- **Công nghệ**: RabbitMQ đã được chọn cho Event Bus.
- **Triển khai**: Có thể container (Docker/K8s) để dễ mở rộng.
- **Bảo mật**: Authentication/authorization cho API quản lý job và (nếu cần) cho kết nối RabbitMQ.
- **Tương thích**: Các service hiện tại có thể tích hợp qua HTTP API và client SDK (ví dụ Node.js, Python, Go… tùy stack).

---

## 5. Phụ thuộc & Rủi ro

| Phụ thuộc | Ghi chú |
|-----------|---------|
| RabbitMQ | Cần cluster/instance RabbitMQ ổn định, có backup. |
| Hạ tầng | Network, DNS, firewall cho các service gọi tới Scheduler & Event Bus. |

| Rủi ro | Mitigation |
|--------|------------|
| RabbitMQ single point of failure | Thiết kế cluster, mirroring queue (sẽ chi tiết ở phase Kiến trúc). |
| Job trùng lần chạy | Idempotency, lock/distributed lock khi chạy job. |

---

## 6. Handoff sang Business BA

- **Đầu vào cho BA**: PRD này + Epic & User stories (file riêng).
- **Kỳ vọng**: Business BA sẽ làm rõ luồng nghiệp vụ (process flows), FRS chi tiết cho từng capability (Job Scheduler, Event Bus), use cases và glossary.
- **Output BA**: `docs/sdlc/ba/business/` — FRS, process flows.

---

## 7. Tài liệu tham chiếu

- Epic & User stories: `docs/sdlc/po/epic-job-scheduler-event-bus.md`
- SDLC workflow: `docs/sdlc/SDLC-WORKFLOW.md`
