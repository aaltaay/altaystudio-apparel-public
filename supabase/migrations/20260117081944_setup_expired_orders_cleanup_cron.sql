/*
  # Setup Scheduled Cleanup for Expired Unpaid Orders

  This migration sets up a scheduled job to automatically delete unpaid orders
  that have been pending for more than 7 days.

  1. Prerequisites
    - pg_cron extension must be enabled
    - cleanup_expired_unpaid_orders() function created in previous migration

  2. Schedule
    - Runs daily at 3:00 AM UTC
    - Deletes orders where payment_status = 'unpaid' and expires_at < now()

  3. Logging
    - Results are logged to webhook_events table for audit trail
*/

-- Enable pg_cron extension if not already enabled
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Grant usage to postgres user (required for scheduling)
GRANT USAGE ON SCHEMA cron TO postgres;

-- Remove existing job if it exists (using a DO block for conditional deletion)
DO $cleanup_setup$
BEGIN
  PERFORM cron.unschedule('cleanup-expired-unpaid-orders');
EXCEPTION
  WHEN undefined_table THEN NULL;
  WHEN OTHERS THEN NULL;
END $cleanup_setup$;

-- Schedule the cleanup job to run daily at 3:00 AM UTC
SELECT cron.schedule(
  'cleanup-expired-unpaid-orders',
  '0 3 * * *',
  'SELECT cleanup_expired_unpaid_orders()'
);
