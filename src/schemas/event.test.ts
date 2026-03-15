import { describe, it, expect } from 'vitest';
import { publishEventSchema } from './event.js';

describe('publishEventSchema', () => {
  it('accepts valid body', () => {
    const result = publishEventSchema.safeParse({
      topic: 'order.created',
      routingKey: 'order.created',
      payload: { orderId: '123' },
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.headers).toEqual({});
    }
  });
  it('rejects missing topic', () => {
    const result = publishEventSchema.safeParse({
      routingKey: 'order.created',
      payload: {},
    });
    expect(result.success).toBe(false);
  });
  it('rejects missing routingKey', () => {
    const result = publishEventSchema.safeParse({
      topic: 'order.created',
      payload: {},
    });
    expect(result.success).toBe(false);
  });
});
