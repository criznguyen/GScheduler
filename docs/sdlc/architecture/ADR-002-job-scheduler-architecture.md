# ADR-002: Kiến trúc Job Scheduler (Worker pool vs Embedded, tech choice)

## Status
Accepted

## Context

Job Scheduler cần **đánh giá lịch (cron/interval)** và **thực thi job** (gọi handler: URL, script, function). Cần quyết định:

1. **Mô hình thực thi**: Embedded (scheduler và executor trong cùng process với API) vs **Worker pool** (process/container riêng chỉ lo đọc job và chạy).
2. **Job store**: Nơi lưu job definition và run history — DB (PostgreSQL, MySQL) hoặc chỉ in-memory (không phù hợp production).
3. **Công nghệ**: Ngôn ngữ, framework, thư viện cron/scheduling.

**Lựa chọn kiến trúc**:
- **Embedded**: Đơn giản, ít component; nhưng scale API và scale executor gắn chặt, một process chết ảnh hưởng cả API và job run; khó scale ngang riêng worker.
- **Worker pool (tách process)**: API chỉ quản lý CRUD job và đọc/ghi store; Worker(s) riêng định kỳ load job, đánh giá cron/interval và thực thi. Scale worker độc lập; lỗi worker không làm API down.

**Job store**: Cần persistence cho job và run history (audit, retry, monitoring). DB quan hệ (PostgreSQL/MySQL) phù hợp: schema đơn giản (jobs, job_runs), query linh hoạt.

## Decision

- **Kiến trúc**: **Tách biệt API và Scheduler Worker (worker pool)**.
  - **API service**: REST API quản lý job (CRUD), list jobs, get runs/history, health. Đọc/ghi job store (DB).
  - **Scheduler Worker**: Process (hoặc container) riêng: định kỳ poll/load jobs từ DB, đánh giá cron/interval, ghi run (start/end/status), gọi handler (HTTP callback, script, tùy thiết kế). Có thể chạy nhiều instance worker với cơ chế lock (e.g. advisory lock, leader election) để tránh chạy trùng job.
- **Job store**: **Database quan hệ** (PostgreSQL hoặc MySQL) lưu bảng `jobs` (definition) và `job_runs` (lịch sử mỗi lần chạy). Chi tiết schema do Technical BA/Dev quyết định.
- **Công nghệ**: Để phase Technical BA và Dev chọn (ngôn ngữ, framework); kiến trúc không phụ thuộc ngôn ngữ cụ thể. Worker cần thư viện cron parsing (e.g. cron expression) và có thể dùng thư viện scheduling (e.g. node-cron, APScheduler, go cron) hoặc tự đánh giá next run từ DB.

**Chính sách chồng lấn**: Khi job đang chạy mà đến lịch lần tiếp — mặc định **skip** (không queue thêm run) hoặc **queue** tùy cấu hình; tránh parallel nếu handler không idempotent. Ghi rõ trong FRS/API spec.

## Consequences

- **Positive**:
  - Scale API và Worker độc lập; Worker có thể tăng replica (với lock để tránh duplicate execution).
  - Job và run history persistent, dễ audit và retry.
  - API đơn giản, chỉ CRUD + query; logic scheduling tập trung ở Worker.
- **Negative**:
  - Hai component cần deploy và monitor (API + Worker).
  - Cần cơ chế lock/leader để multi-worker không chạy cùng job cùng lúc; thiết kế đơn giản: 1 worker, hoặc N worker + DB advisory lock theo job id.
