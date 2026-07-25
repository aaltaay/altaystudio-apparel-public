/*
  # Webhook Events Tracking Table

  1. New Tables
    - `webhook_events`
      - `id` (uuid, primary key)
      - `event_id` (text, unique) - Stripe event ID
      - `event_type` (text) - Type of webhook event
      - `session_id` (text) - Checkout session ID if available
      - `customer_id` (text) - Stripe customer ID
      - `customer_email` (text) - Customer email
      - `payment_status` (text) - Payment status
      - `mode` (text) - payment or subscription
      - `metadata` (jsonb) - Full event metadata
      - `email_sent` (boolean) - Whether email was sent
      - `email_error` (text) - Error message if email failed
      - `resend_email_id` (text) - Resend API email ID if successful
      - `processed_at` (timestamptz) - When event was processed
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on `webhook_events` table
    - Only service role can insert/update
    - Authenticated users can view their own events by email
*/

-- Create webhook_events table
CREATE TABLE IF NOT EXISTS webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id text UNIQUE NOT NULL,
  event_type text NOT NULL,
  session_id text,
  customer_id text,
  customer_email text,
  payment_status text,
  mode text,
  metadata jsonb,
  email_sent boolean DEFAULT false,
  email_error text,
  resend_email_id text,
  processed_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_webhook_events_session_id ON webhook_events(session_id);
CREATE INDEX IF NOT EXISTS idx_webhook_events_customer_email ON webhook_events(customer_email);
CREATE INDEX IF NOT EXISTS idx_webhook_events_event_type ON webhook_events(event_type);
CREATE INDEX IF NOT EXISTS idx_webhook_events_created_at ON webhook_events(created_at DESC);

-- Enable RLS
ALTER TABLE webhook_events ENABLE ROW LEVEL SECURITY;

-- Service role can do everything (webhook function uses service role)
CREATE POLICY "Service role can manage webhook events"
  ON webhook_events
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Authenticated users can view their own webhook events
CREATE POLICY "Users can view own webhook events"
  ON webhook_events
  FOR SELECT
  TO authenticated
  USING (customer_email = (SELECT email FROM auth.users WHERE id = auth.uid()));