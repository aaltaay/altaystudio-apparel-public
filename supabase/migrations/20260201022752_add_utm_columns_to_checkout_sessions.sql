/*
  # Add UTM Tracking Columns to Checkout Sessions

  1. Changes
    - Add UTM columns to checkout_sessions table
    - These are passed through to admin_orders when order is created

  2. Purpose
    - Store campaign attribution data during checkout
    - Transfer to admin_orders upon successful checkout
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'checkout_sessions' AND column_name = 'utm_source'
  ) THEN
    ALTER TABLE checkout_sessions ADD COLUMN utm_source text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'checkout_sessions' AND column_name = 'utm_medium'
  ) THEN
    ALTER TABLE checkout_sessions ADD COLUMN utm_medium text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'checkout_sessions' AND column_name = 'utm_campaign'
  ) THEN
    ALTER TABLE checkout_sessions ADD COLUMN utm_campaign text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'checkout_sessions' AND column_name = 'utm_term'
  ) THEN
    ALTER TABLE checkout_sessions ADD COLUMN utm_term text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'checkout_sessions' AND column_name = 'utm_content'
  ) THEN
    ALTER TABLE checkout_sessions ADD COLUMN utm_content text;
  END IF;
END $$;