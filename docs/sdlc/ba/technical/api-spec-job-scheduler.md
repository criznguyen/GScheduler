# API Spec — Job Scheduler (GScheduler)

**Phiên bản:** 1.0  
**Ngày:** 2025-03-15  
**Base path:** `/api/v1`  
**Tham chiếu:** [FRS](../ba/business/FRS-job-scheduler-event-bus.md), [container-diagram](../../architecture/container-diagram.md)

---

## Chung

- **Auth**: Mọi endpoint (trừ health nếu cấu hình public) yêu cầu header `Authorization: Bearer <token>` hoặc `X-API-Key: <key>`.
- **Content-Type**: `application/json` cho request/response body.
- **Error format**: `{ "error": { "code": "...", "message": "..." } }`; HTTP status 4xx/5xx.

---

## POST /api/v1/jobs

**Purpose**: Tạo job mới (cron hoặc interval).

**Request**:
- **Headers**: `Authorization` (hoặc `X-API-Key`), `Content-Type: application/json`
- **Body**:
```json
{
  "name": "string",
  "schedule": {
    "type": "cron",
    "expression": "0 */5 * * * *"
  },
  "handler": {
    "type": "http",
    "url": "https://example.com/webhook",
    "method": "POST"
  },
  "overlapPolicy": "skip",
  "retry": {
    "maxAttempts": 3,
    "backoff": "exponential",
    "initialDelaySeconds": 60
  },
  "enabled": true
}
```
- `schedule.type`: `"cron"` | `"interval"`. Với `interval`: dùng `intervalSeconds` (e.g. 300) thay cho `expression`.
- `overlapPolicy`: `"skip"` | `"queue"` | `"parallel"` (khi job đang chạy mà đến lịch lần tiếp).
- `retry`: tùy chọn; `backoff`: `"fixed"` | `"exponential"`.

**Response**:
- **201**: `{ "id": "uuid", "name": "...", "schedule": {...}, "handler": {...}, "enabled": true, "createdAt": "ISO8601" }`
- **400**: Validation error (cron/interval invalid, handler invalid).
- **401/403**: Unauthorized / Forbidden.

**Contract**: Chi tiết schema xem OpenAPI spec (generate sau).

---

## GET /api/v1/jobs

**Purpose**: Danh sách job (có filter, pagination).

**Request**:
- **Headers**: Auth.
- **Query**: `enabled` (boolean, optional), `page` (default 1), `limit` (default 20, max 100).

**Response**:
- **200**: `{ "items": [ { "id", "name", "schedule", "handler", "enabled", "createdAt", "updatedAt" } ], "total": number, "page", "limit" }`
- **401/403**: Unauthorized / Forbidden.

---

## GET /api/v1/jobs/:id

**Purpose**: Chi tiết một job.

**Request**:
- **Headers**: Auth.
- **Path**: `id` — job ID (UUID).

**Response**:
- **200**: `{ "id", "name", "schedule", "handler", "overlapPolicy", "retry", "enabled", "createdAt", "updatedAt" }`
- **404**: Job không tồn tại.
- **401/403**: Unauthorized / Forbidden.

---

## PUT /api/v1/jobs/:id

**Purpose**: Cập nhật job (schedule, handler, enabled, retry, overlapPolicy).

**Request**:
- **Headers**: Auth, Content-Type.
- **Path**: `id` — job ID.
- **Body**: Cùng cấu trúc như POST (các field optional; chỉ gửi field cần đổi).

**Response**:
- **200**: Job đã cập nhật (full object).
- **400**: Validation error.
- **404**: Job không tồn tại.
- **401/403**: Unauthorized / Forbidden.

---

## DELETE /api/v1/jobs/:id

**Purpose**: Xóa job; sau khi xóa job không còn được thực thi.

**Request**:
- **Headers**: Auth.
- **Path**: `id` — job ID.

**Response**:
- **204**: No content (thành công).
- **404**: Job không tồn tại.
- **401/403**: Unauthorized / Forbidden.

---

## GET /api/v1/jobs/:id/runs

**Purpose**: Lịch sử các lần chạy của job (job runs/history).

**Request**:
- **Headers**: Auth.
- **Path**: `id` — job ID.
- **Query**: `page`, `limit` (default 20), `status` (optional: running | success | failed).

**Response**:
- **200**: `{ "items": [ { "runId", "jobId", "startedAt", "finishedAt", "status", "errorMessage", "attempt" } ], "total", "page", "limit" }`
- **404**: Job không tồn tại.
- **401/403**: Unauthorized / Forbidden.

---

## GET /api/v1/health

**Purpose**: Health check — ứng dụng và (tùy chọn) dependency (DB, RabbitMQ).

**Request**:
- **Headers**: Không bắt buộc auth (có thể cấu hình public cho load balancer/K8s).

**Response**:
- **200**: `{ "status": "ok", "checks": { "db": "ok", "rabbitmq": "ok" } }` — tùy implementation.
- **503**: `{ "status": "degraded" | "down", "checks": { "db": "error", ... } }` khi có dependency lỗi.

**Contract**: Chi tiết từng check do implementation; có thể có `/health/live`, `/health/ready` tách biệt (live = process up, ready = có thể nhận traffic).
