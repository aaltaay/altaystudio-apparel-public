/*
  # Add AI Order Payment Tracking

  This migration adds support for pre-payment AI orders that are created before 
  Stripe checkout, allowing the Order Assistant to generate real order URLs.

  1. New Columns on `admin_orders`
    - `payment_status` (text): 'unpaid' or 'paid' - tracks whether order has been paid
    - `cart_snapshot` (jsonb): Stores complete cart data for unpaid orders
    - `expires_at` (timestamptz): When unpaid orders should be auto-deleted (7 days)

  2. Changes
    - Default `payment_status` is 'paid' for backward compatibility with existing orders
    - New AI-created orders will be set to 'unpaid' until Stripe payment completes
    - Updated `generate_order_reference()` function to accept optional prefix parameter

  3. Indexes
    - Added index on `payment_status` for efficient filtering

  4. Cleanup Function
    - Created function to delete expired unpaid orders
    - Designed to be called by pg_cron or external scheduler
*/

-- Add payment_status column with default 'paid' for existing orders
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'admin_orders' AND column_name = 'payment_status'
  ) THEN
    ALTER TABLE admin_orders ADD COLUMN payment_status text NOT NULL DEFAULT 'paid';
  END IF;
END $$;

-- Add cart_snapshot column for storing complete cart data before payment
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'admin_orders' AND column_name = 'cart_snapshot'
  ) THEN
    ALTER TABLE admin_orders ADD COLUMN cart_snapshot jsonb;
  END IF;
END $$;

-- Add expires_at column for auto-cleanup of unpaid orders
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'admin_orders' AND column_name = 'expires_at'
  ) THEN
    ALTER TABLE admin_orders ADD COLUMN expires_at timestamptz;
  END IF;
END $$;

-- Add index on payment_status for efficient filtering
CREATE INDEX IF NOT EXISTS idx_admin_orders_payment_status ON admin_orders(payment_status);

-- Add index on expires_at for cleanup queries
CREATE INDEX IF NOT EXISTS idx_admin_orders_expires_at ON admin_orders(expires_at) WHERE expires_at IS NOT NULL;

-- Update generate_order_reference function to accept optional prefix
CREATE OR REPLACE FUNCTION generate_order_reference(prefix text DEFAULT 'ALT')
RETURNS text AS $$
DECLARE
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result text;
  i integer;
BEGIN
  result := prefix || '-';
  FOR i IN 1..6 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Create function to clean up expired unpaid orders
CREATE OR REPLACE FUNCTION cleanup_expired_unpaid_orders()
RETURNS TABLE(deleted_count integer, deleted_references text[]) AS $$
DECLARE
  deleted_refs text[];
  count_deleted integer;
BEGIN
  -- Get references of orders to be deleted for logging
  SELECT array_agg(order_reference) INTO deleted_refs
  FROM admin_orders
  WHERE payment_status = 'unpaid' 
    AND expires_at IS NOT NULL 
    AND expires_at < now();

  -- Delete related order_artwork records first
  DELETE FROM order_artwork
  WHERE order_id IN (
    SELECT id FROM admin_orders
    WHERE payment_status = 'unpaid' 
      AND expires_at IS NOT NULL 
      AND expires_at < now()
  );

  -- Delete related order_status_history records
  DELETE FROM order_status_history
  WHERE order_id IN (
    SELECT id FROM admin_orders
    WHERE payment_status = 'unpaid' 
      AND expires_at IS NOT NULL 
      AND expires_at < now()
  );

  -- Delete related order_messages records
  DELETE FROM order_messages
  WHERE order_id IN (
    SELECT id FROM admin_orders
    WHERE payment_status = 'unpaid' 
      AND expires_at IS NOT NULL 
      AND expires_at < now()
  );

  -- Delete the expired unpaid orders
  DELETE FROM admin_orders
  WHERE payment_status = 'unpaid' 
    AND expires_at IS NOT NULL 
    AND expires_at < now();

  GET DIAGNOSTICS count_deleted = ROW_COUNT;

  RETURN QUERY SELECT count_deleted, COALESCE(deleted_refs, ARRAY[]::text[]);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add check constraint for payment_status values
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'admin_orders_payment_status_check'
  ) THEN
    ALTER TABLE admin_orders 
    ADD CONSTRAINT admin_orders_payment_status_check 
    CHECK (payment_status IN ('unpaid', 'paid'));
  END IF;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;
