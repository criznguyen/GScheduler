# System Context — Job Scheduler & Event Bus (GScheduler)

**Phiên bản:** 1.0  
**Ngày:** 2025-03-15  
**Nguồn:** [FRS](../ba/business/FRS-job-scheduler-event-bus.md), [process-flows](../ba/business/process-flows.md)

---

## 1. Tổng quan

GScheduler là **hệ thống service dùng chung** gồm hai thành phần chính: **Job Scheduler** (cron/interval jobs, retry, history) và **Event Bus** (Publish/Subscribe trên RabbitMQ). Các service khác và người vận hành tương tác với GScheduler qua API và SDK; GScheduler tích hợp với RabbitMQ và (tùy triển khai) một job store (DB).

---

## 2. Hệ thống và Actor (C4 Level 1 — System Context)

```
                    +------------------+
                    |   Developer /    |
                    |   Backend Team   |
                    +--------+--------+
                             |
                             | Đăng ký job, gọi API, dùng SDK
                             v
    +------------------+   +======================+   +------------------+
    |  DevOps /        |   |                      |   |  Các Service     |
    |  Vận hành        |---|   GScheduler         |---|  (Producer /     |
    |                  |   |   (Job Scheduler +   |   |   Consumer)       |
    |  Monitor, health,|   |    Event Bus API)    |   |                  |
    |  xử lý sự cố     |   |                      |   |  Publish event,  |
    +------------------+   +==========+===========+   |  Subscribe queue |
                             |        |              +------------------+
                             |        |
              Job store      |        |  Publish/Subscribe
              (DB)           |        |  (AMQP)
                             v        v
                    +--------+   +------------------+
                    |  DB    |   |    RabbitMQ      |
                    | (jobs, |   |  (topic exchange,|
                    |  runs) |   |   queues)        |
                    +--------+   +------------------+
```

---

## 3. Mô tả các hệ thống và actor

| Actor / Hệ thống | Mô tả | Tương tác với GScheduler |
|------------------|--------|---------------------------|
| **Developer / Backend Team** | Người phát triển tích hợp service với nền tảng chung | Đăng ký job (API), cập nhật/xóa job; (tùy chọn) gọi API publish event; sử dụng SDK subscribe. |
| **DevOps / Vận hành** | Vận hành, giám sát hạ tầng | Xem danh sách job, trạng thái, lịch sử chạy; health check; cấu hình RabbitMQ (exchange, queue). |
| **Các Service (Producer/Consumer)** | Các microservice hoặc ứng dụng trong hệ sinh thái | **Producer**: Publish event qua HTTP API hoặc SDK. **Consumer**: Subscribe queue qua SDK/AMQP, nhận và xử lý message. |
| **GScheduler** | Service dùng chung: Job Scheduler + Event Bus | Cung cấp API quản lý job; (tùy chọn) HTTP gateway publish; Scheduler Worker thực thi job; tích hợp RabbitMQ. |
| **DB (Job store)** | Cơ sở dữ liệu lưu job definition và run history | GScheduler đọc/ghi job, runs; Scheduler Worker đọc job và ghi run. |
| **RabbitMQ** | Message broker cho Event Bus | GScheduler (và SDK) publish message; Consumer subscribe queue; topic exchange, durable queue. |

---

## 4. Luồng chính (tóm tắt)

- **Job**: Developer/Service → API GScheduler → tạo/cập nhật job (lưu DB). Scheduler Worker đọc job từ DB, chạy đúng lịch, ghi run vào DB.
- **Event**: Producer → API hoặc SDK → RabbitMQ (exchange + routing key). Consumer (SDK/AMQP) subscribe queue → nhận message → ack/nack.
- **Monitor**: DevOps/Developer → API GScheduler (list jobs, get runs, health) → giám sát và xử lý sự cố.

---

## 5. Ràng buộc bên ngoài

- **RabbitMQ**: Đã chọn cho Event Bus; cần cluster/instance ổn định (xem ADR-001).
- **Hạ tầng**: Network, DNS, firewall cho phép các service gọi tới GScheduler và kết nối RabbitMQ.
- **Bảo mật**: API quản lý job (và nếu có publish qua HTTP) cần auth (token/API key); kết nối RabbitMQ có thể dùng credentials (FR-009, FR-010).
