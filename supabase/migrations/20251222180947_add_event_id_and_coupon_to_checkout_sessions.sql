/*
  # Add Analytics Event ID and Coupon Tracking to Checkout Sessions

  1. New Columns
    - `event_id` (text) - UUID for Meta Conversions API deduplication
    - `coupon_code` (text) - Applied coupon code for tracking

  2. Purpose
    - event_id: Links client-side analytics events to server-side Purchase events
    - coupon_code: Tracks coupon usage for analytics attribution

  3. Important Notes
    - event_id is generated client-side and passed through checkout flow
    - Used by Meta CAPI for event deduplication between browser and server
    - coupon_code tracks which coupons led to conversions
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'checkout_sessions' AND column_name = 'event_id'
  ) THEN
    ALTER TABLE checkout_sessions ADD COLUMN event_id text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'checkout_sessions' AND column_name = 'coupon_code'
  ) THEN
    ALTER TABLE checkout_sessions ADD COLUMN coupon_code text;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_checkout_sessions_event_id ON checkout_sessions(event_id);
