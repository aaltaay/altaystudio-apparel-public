/*
  # Add UTM Tracking Columns to Admin Orders

  1. Changes
    - Add `utm_source` column to admin_orders
    - Add `utm_medium` column to admin_orders
    - Add `utm_campaign` column to admin_orders
    - Add `utm_term` column to admin_orders
    - Add `utm_content` column to admin_orders

  2. Purpose
    - Track which marketing campaigns led to each order
    - Enable conversion rate calculations by campaign
    - Connect orders to their traffic sources
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'admin_orders' AND column_name = 'utm_source'
  ) THEN
    ALTER TABLE admin_orders ADD COLUMN utm_source text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'admin_orders' AND column_name = 'utm_medium'
  ) THEN
    ALTER TABLE admin_orders ADD COLUMN utm_medium text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'admin_orders' AND column_name = 'utm_campaign'
  ) THEN
    ALTER TABLE admin_orders ADD COLUMN utm_campaign text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'admin_orders' AND column_name = 'utm_term'
  ) THEN
    ALTER TABLE admin_orders ADD COLUMN utm_term text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'admin_orders' AND column_name = 'utm_content'
  ) THEN
    ALTER TABLE admin_orders ADD COLUMN utm_content text;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_admin_orders_utm_campaign ON admin_orders(utm_campaign);
CREATE INDEX IF NOT EXISTS idx_admin_orders_utm_source ON admin_orders(utm_source);