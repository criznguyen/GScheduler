# Release & Monitor — Job Scheduler & Event Bus (GScheduler)

**Phiên bản:** 1.0  
**Ngày:** 2025-03-15  
**Nguồn:** [container-diagram](../architecture/container-diagram.md), [tech-stack](../dev/tech-lead/tech-stack-and-decisions.md), [test-execution-and-signoff](../qe/test-execution-and-signoff.md)

---

## 1. Release steps

### 1.1 Pre-release

- [ ] QE sign-off đã hoàn thành ([test-execution-and-signoff.md](../qe/test-execution-and-signoff.md)); không còn P0/P1 mở.
- [ ] Branch release đã tag (e.g. `v1.0.0`); changelog/release notes cập nhật.
- [ ] DB migrations đã test trên staging; script migration sẵn sàng chạy trước khi deploy API/Worker.
- [ ] Secret (DB URL, RabbitMQ URL, API keys) đã cấu hình trong secret manager hoặc env của môi trường đích (không nằm trong image/code).

### 1.2 Deploy order

1. **Database**: Chạy migrations (jobs, job_runs) trên DB production (hoặc managed DB đã tạo). Verify schema.
2. **RabbitMQ**: Đảm bảo cluster/instance đang chạy; exchange (topic) và queue mẫu (nếu cần) đã tạo theo runbook/script (FRS FR-008).
3. **Scheduler API**: Deploy container/pod; env chỉ tới DB và (nếu có) RabbitMQ; health check endpoint dùng cho LB/K8s readiness. Rolling update nếu có nhiều replica.
4. **Scheduler Worker**: Deploy container/pod; env chỉ tới DB (cùng DB với API). Nếu nhiều replica: đảm bảo cơ chế lock (advisory lock / leader) đã bật để tránh chạy trùng job. Rolling update.
5. **Event Bus HTTP gateway** (nếu có): Nằm trong Scheduler API hoặc service riêng; cần env RabbitMQ. Deploy cùng hoặc sau API.
6. **Smoke**: Gọi GET /api/v1/health; tạo job test, kiểm tra Worker chạy (hoặc chờ 1 chu kỳ); (tùy chọn) publish event test.

### 1.3 Rollback

- **API / Worker**: Rollback về image/version trước (K8s: `kubectl rollout undo deployment/gscheduler-api` hoặc tương đương). DB schema thường tương thích ngược (không xóa cột ngay); nếu migration mới thêm cột nullable thì rollback code vẫn chạy được.
- **DB migration**: Nếu đã chạy migration không tương thích ngược, cần script rollback migration (down) và chạy sau khi rollback code. Ưu tiên migration backward-compatible (thêm cột nullable, bảng mới).
- **RabbitMQ**: Thường không rollback; chỉ cấu hình (exchange/queue) giữ nguyên. Message trong queue vẫn xử lý bởi consumer cũ/mới tùy version.

---

## 2. Health & monitoring

### 2.1 Health check

- **Endpoint**: GET /api/v1/health (hoặc /health/ready, /health/live tùy implementation).
- **Nội dung**: Trả 200 khi service + DB (và optional RabbitMQ) ok; 503 khi dependency down. K8s: dùng làm readiness/liveness probe.
- **Tần suất**: Probe theo cấu hình K8s (e.g. mỗi 10s); load balancer health check tương tự.

### 2.2 Monitoring (gợi ý)

- **Metrics** (tùy chọn): Số job runs (success/failed) theo job hoặc tổng; số event publish; latency API. Export Prometheus format (e.g. /metrics) hoặc gửi tới hệ thống metric trung tâm.
- **Logging**: Structured log (JSON); log level (info, error); không log secret. Tập trung log (e.g. ELK, Loki) để trace job run và lỗi.
- **Alert**: Cảnh báo khi health 503 kéo dài; (tùy chọn) tỷ lệ job failed cao; RabbitMQ connection down; disk/memory của Worker/API.

### 2.3 Runbook (tóm tắt)

- **API không phản hồi**: Kiểm tra pod/container, log, DB connectivity; restart pod nếu cần; scale replica nếu tải cao.
- **Worker không chạy job**: Kiểm tra log Worker; DB connectivity; cron/interval có đúng timezone; job enabled; lock (nếu multi instance) có block không.
- **RabbitMQ không kết nối**: Kiểm tra network, credential, RabbitMQ cluster status; xem queue/exchange có tồn tại không.
- **Job run failed liên tục**: Xem run history (GET /jobs/:id/runs), error_message; kiểm tra handler (URL, timeout, target service); retry đã hết chưa; có cần sửa job (handler, schedule) hay không.

---

## 3. Tài liệu tham chiếu

- [Container diagram](../architecture/container-diagram.md) — thành phần deploy.
- [Tech stack](../dev/tech-lead/tech-stack-and-decisions.md) — DB, RabbitMQ, deployment.
- [Test execution & sign-off](../qe/test-execution-and-signoff.md) — điều kiện trước release.
