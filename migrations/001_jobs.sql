-- Jobs table: job definitions for scheduler
CREATE TABLE IF NOT EXISTS jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  schedule_type VARCHAR(20) NOT NULL CHECK (schedule_type IN ('cron', 'interval')),
  schedule_expression VARCHAR(255),
  interval_seconds INTEGER,
  handler_type VARCHAR(50) NOT NULL DEFAULT 'http',
  handler_config JSONB NOT NULL DEFAULT '{}',
  overlap_policy VARCHAR(20) NOT NULL DEFAULT 'skip' CHECK (overlap_policy IN ('skip', 'queue', 'parallel')),
  retry_max_attempts INTEGER NOT NULL DEFAULT 0,
  retry_backoff_type VARCHAR(20) NOT NULL DEFAULT 'exponential' CHECK (retry_backoff_type IN ('fixed', 'exponential')),
  retry_initial_delay_seconds INTEGER NOT NULL DEFAULT 60,
  enabled BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT jobs_cron_has_expression CHECK (
    (schedule_type = 'cron' AND schedule_expression IS NOT NULL AND interval_seconds IS NULL) OR
    (schedule_type = 'interval' AND schedule_expression IS NULL AND interval_seconds IS NOT NULL AND interval_seconds > 0)
  )
);

CREATE INDEX idx_jobs_enabled ON jobs(enabled) WHERE enabled = true;
CREATE INDEX idx_jobs_updated_at ON jobs(updated_at);
