import { describe, it, expect, vi, beforeEach } from 'vitest';
import { runHealthCheck } from './health.js';

const mockRelease = vi.fn();
const mockConnect = vi.fn();
const mockQuery = vi.fn();

vi.mock('../db.js', () => ({
  getPool: vi.fn(() => ({
    connect: mockConnect,
  })),
}));

describe('health', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockConnect.mockResolvedValue({
      query: mockQuery,
      release: mockRelease,
    });
    mockQuery.mockResolvedValue(undefined);
  });

  describe('runHealthCheck', () => {
    it('returns ok when db and rabbitmq ok', async () => {
      const result = await runHealthCheck({
        check: async () => true,
      });
      expect(result.status).toBe('ok');
      expect(result.checks.db).toBe('ok');
      expect(result.checks.rabbitmq).toBe('ok');
    });
    it('returns down when db fails', async () => {
      mockConnect.mockRejectedValueOnce(new Error('fail'));
      const result = await runHealthCheck({ check: async () => true });
      expect(result.status).toBe('down');
      expect(result.checks.db).toBe('error');
    });
    it('returns down when rabbitmq fails', async () => {
      const result = await runHealthCheck({
        check: async () => false,
      });
      expect(result.status).toBe('down');
      expect(result.checks.rabbitmq).toBe('error');
    });
  });
});
