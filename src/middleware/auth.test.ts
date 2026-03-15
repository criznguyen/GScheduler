import { describe, it, expect, vi } from 'vitest';
import { requireApiKey } from './auth.js';

describe('requireApiKey', () => {
  it('calls done() when key matches', () => {
    const middleware = requireApiKey('secret');
    const request = { headers: { 'x-api-key': 'secret' } } as any;
    const reply = { status: vi.fn().mockReturnThis(), send: vi.fn() } as any;
    const done = vi.fn();
    middleware(request, reply, done);
    expect(done).toHaveBeenCalledWith();
    expect(reply.status).not.toHaveBeenCalled();
  });

  it('returns 401 when key is missing', () => {
    const middleware = requireApiKey('secret');
    const request = { headers: {} } as any;
    const reply = { status: vi.fn().mockReturnThis(), send: vi.fn() } as any;
    const done = vi.fn();
    middleware(request, reply, done);
    expect(reply.status).toHaveBeenCalledWith(401);
    expect(reply.send).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.objectContaining({ code: 'UNAUTHORIZED' }) })
    );
    expect(done).toHaveBeenCalledWith();
  });

  it('returns 401 when key is invalid', () => {
    const middleware = requireApiKey('secret');
    const request = { headers: { 'x-api-key': 'wrong' } } as any;
    const reply = { status: vi.fn().mockReturnThis(), send: vi.fn() } as any;
    const done = vi.fn();
    middleware(request, reply, done);
    expect(reply.status).toHaveBeenCalledWith(401);
  });
});
