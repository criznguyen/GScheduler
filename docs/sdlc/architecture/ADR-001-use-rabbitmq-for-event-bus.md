# ADR-001: Sử dụng RabbitMQ cho Event Bus

## Status
Accepted

## Context

Hệ thống cần một **Event Bus** để các service giao tiếp bất đồng bộ theo mô hình Publish/Subscribe, tách rời producer và consumer. Cần chọn message broker đáp ứng: topic-based routing, durable queue, ack/nack, khả năng mở rộng và vận hành ổn định.

**Lựa chọn so sánh**: RabbitMQ, Apache Kafka, AWS SQS/SNS, Redis Streams, NATS.

- **Kafka**: Phù hợp log streaming, throughput rất cao; operational complexity và ordering semantics mạnh hơn nhu cầu MVP; không cần thiết cho use case đơn giản pub/sub theo topic.
- **SQS/SNS**: Tốt trên AWS nhưng lock-in cloud; cần chạy on-prem hoặc đa cloud thì không phù hợp.
- **Redis Streams**: Nhẹ nhưng không phải broker chuyên dụng; thiếu tính năng DLQ, routing linh hoạt như exchange.
- **NATS**: Nhẹ, tốt cho real-time; persistence và durability kém hơn RabbitMQ cho workload cần đảm bảo không mất message.

**RabbitMQ** cung cấp: topic exchange (routing by key), durable queue, message persistence, ack/nack, DLQ pattern, cluster và mirroring cho HA; cộng đồng và tooling tốt.

## Decision

**Sử dụng RabbitMQ làm message broker cho Event Bus** của GScheduler.

- **Exchange**: Ít nhất **topic exchange** để routing theo routing key (pattern).
- **Queue**: Durable, message persistent theo best practice.
- **Consumer**: Subscribe qua AMQP (SDK hoặc client trực tiếp); ack/nack rõ ràng; (tùy chọn) DLQ cho message lỗi.
- **Publish**: Service publish qua HTTP API (gateway GScheduler) hoặc trực tiếp qua SDK/AMQP tới RabbitMQ.

## Consequences

- **Positive**:
  - Topic-based routing linh hoạt; dễ mở rộng fanout/direct sau.
  - Durable queue + persistent message giảm mất message khi broker restart.
  - Ack/nack và DLQ hỗ trợ độ tin cậy và xử lý lỗi.
  - Có sẵn cluster, mirroring để giảm single point of failure.
- **Negative**:
  - Cần vận hành và monitor RabbitMQ (cluster, disk, memory).
  - Throughput cực cao (hàng trăm nghìn msg/s) có thể cần tune hoặc xem xét Kafka sau; với MVP thường đủ.
