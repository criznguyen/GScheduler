import { describe, it, expect, vi, beforeEach } from 'vitest';
import { JobRepository } from './job-repository.js';

const mockQuery = vi.fn();
const mockConnect = vi.fn(() => ({
  query: mockQuery,
  release: vi.fn(),
}));
const mockPool = {
  query: mockQuery,
  connect: mockConnect,
};

describe('JobRepository', () => {
  let repo: JobRepository;

  beforeEach(() => {
    vi.clearAllMocks();
    repo = new JobRepository(mockPool as never);
  });

  describe('create', () => {
    it('inserts job with cron schedule', async () => {
      const row = {
        id: 'id-1',
        name: 'Cron Job',
        schedule_type: 'cron',
        schedule_expression: '0 * * * *',
        interval_seconds: null,
        handler_type: 'http',
        handler_config: { url: 'https://x.com', method: 'POST' },
        overlap_policy: 'skip',
        retry_max_attempts: 3,
        retry_backoff_type: 'exponential',
        retry_initial_delay_seconds: 60,
        enabled: true,
        created_at: new Date(),
        updated_at: new Date(),
      };
      mockQuery.mockResolvedValueOnce({ rows: [row] });
      const result = await repo.create({
        name: 'Cron Job',
        schedule: { type: 'cron', expression: '0 * * * *' },
        handler: { type: 'http', url: 'https://x.com', method: 'POST' },
        enabled: true,
      });
      expect(result).toEqual(row);
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO jobs'),
        expect.arrayContaining(['Cron Job', 'cron', '0 * * * *', null])
      );
    });

    it('inserts job with interval schedule', async () => {
      const row = {
        id: 'id-2',
        name: 'Interval',
        schedule_type: 'interval',
        schedule_expression: null,
        interval_seconds: 300,
        handler_type: 'http',
        handler_config: { url: 'https://y.com', method: 'GET' },
        overlap_policy: 'skip',
        retry_max_attempts: 0,
        retry_backoff_type: 'exponential',
        retry_initial_delay_seconds: 60,
        enabled: true,
        created_at: new Date(),
        updated_at: new Date(),
      };
      mockQuery.mockResolvedValueOnce({ rows: [row] });
      await repo.create({
        name: 'Interval',
        schedule: { type: 'interval', intervalSeconds: 300 },
        handler: { type: 'http', url: 'https://y.com', method: 'GET' },
      });
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO jobs'),
        expect.arrayContaining([300])
      );
    });
  });

  describe('getById', () => {
    it('returns null when not found', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [] });
      const result = await repo.getById('missing');
      expect(result).toBeNull();
    });
    it('returns job when found', async () => {
      const row = { id: 'x', name: 'J', schedule_type: 'cron', schedule_expression: '0 0 * * *', interval_seconds: null, handler_type: 'http', handler_config: {}, overlap_policy: 'skip', retry_max_attempts: 0, retry_backoff_type: 'exponential', retry_initial_delay_seconds: 60, enabled: true, created_at: new Date(), updated_at: new Date() };
      mockQuery.mockResolvedValueOnce({ rows: [row] });
      const result = await repo.getById('x');
      expect(result).toEqual(row);
    });
  });

  describe('delete', () => {
    it('returns true when row deleted', async () => {
      mockQuery.mockResolvedValueOnce({ rowCount: 1 });
      const result = await repo.delete('id');
      expect(result).toBe(true);
    });
    it('returns false when no row', async () => {
      mockQuery.mockResolvedValueOnce({ rowCount: 0 });
      const result = await repo.delete('id');
      expect(result).toBe(false);
    });
  });

  describe('countRunningByJobId', () => {
    it('returns count of running runs', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [{ count: '2' }] });
      const result = await repo.countRunningByJobId('job-1');
      expect(result).toBe(2);
    });
  });

  describe('getLastRun', () => {
    it('returns last run by started_at', async () => {
      const run = { id: 'r1', job_id: 'j1', started_at: new Date(), finished_at: null, status: 'success', error_message: null, attempt: 1 };
      mockQuery.mockResolvedValueOnce({ rows: [run] });
      const result = await repo.getLastRun('j1');
      expect(result).toEqual(run);
    });
    it('returns null when no runs', async () => {
      mockQuery.mockResolvedValueOnce({ rows: [] });
      const result = await repo.getLastRun('j1');
      expect(result).toBeNull();
    });
  });
});
