# API Spec — Event Bus (GScheduler)

**Phiên bản:** 1.0  
**Ngày:** 2025-03-15  
**Tham chiếu:** [FRS](../ba/business/FRS-job-scheduler-event-bus.md), [ADR-001](../../architecture/ADR-001-use-rabbitmq-for-event-bus.md)

---

## 1. HTTP Gateway — Publish event (optional)

Nếu GScheduler cung cấp HTTP gateway để service publish event (thay vì chỉ dùng SDK/AMQP trực tiếp tới RabbitMQ):

### POST /api/v1/events/publish

**Purpose**: Publish một event lên Event Bus (RabbitMQ topic exchange).

**Request**:
- **Headers**: `Authorization` (hoặc `X-API-Key`), `Content-Type: application/json`
- **Body**:
```json
{
  "topic": "order.created",
  "routingKey": "order.created",
  "payload": { ... },
  "headers": {}
}
```
- `topic` / `routingKey`: dùng cho topic exchange (có thể trùng nhau).
- `payload`: JSON object (event body).
- `headers`: optional, custom headers cho message.

**Response**:
- **202**: Accepted — `{ "messageId": "..." }` (broker đã nhận).
- **400**: Validation error (thiếu topic/routingKey, payload invalid).
- **502/503**: RabbitMQ unavailable.
- **401/403**: Unauthorized / Forbidden.

**Contract**: Producer nhận xác nhận khi message đã được broker nhận (publisher confirm). Chi tiết OpenAPI khi có.

---

## 2. Consumer — SDK / AMQP

**Consumer không dùng REST API**. Service (consumer) tích hợp qua:

- **SDK** (thư viện): Subscribe queue bằng cách cấu hình connection (RabbitMQ URL), tên queue (hoặc queue + exchange + binding), và callback xử lý message. SDK thực hiện AMQP connect, consume, ack/nack.
- **AMQP trực tiếp**: Service dùng client AMQP (e.g. amqp.node, pika, amqp-client) kết nối RabbitMQ, consume từ queue, ack/nack theo logic nghiệp vụ.

**Tài liệu cho Consumer**:
- **Connection**: RabbitMQ connection string (host, port, vhost, user, password) — từ config/env hoặc secret.
- **Exchange**: Tên topic exchange (e.g. `gscheduler.events`), type `topic`.
- **Queue**: Consumer tạo (hoặc dùng sẵn) queue durable, bind với exchange và routing key pattern (e.g. `order.#`, `order.created`).
- **Consume**: Subscribe queue; khi có message, callback nhận `payload` (JSON); sau xử lý gọi `ack()` hoặc `nack(requeue)`.
- **DLQ**: (Tùy chọn) Cấu hình dead-letter exchange/queue cho message nack không requeue; tài liệu runbook trong docs/deploy hoặc architecture.

**Ví dụ (pseudo)**:
```text
SDK.subscribe({
  queue: "my-service.order.events",
  exchange: "gscheduler.events",
  routingKey: "order.#",
  handler: (msg) => { ... process msg.payload ... ; ack(); }
});
```

Schema/contract cho event (tên event, payload structure) có thể mở rộng sau (e.g. catalog event types trong wiki hoặc OpenAPI).
