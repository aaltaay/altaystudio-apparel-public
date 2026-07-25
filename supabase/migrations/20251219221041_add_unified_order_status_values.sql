/*
  # Add unified order status values

  1. New Status Values
    - `send_mockups` - Status for when mockups are being sent to customer
    - `waiting_for_customer` - Status for waiting on customer approval/action

  2. Notes
    - These new values support the unified order progress tracker
    - Existing orders with old status values will continue to work
    - The application code handles mapping between old and new values
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum 
    WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'order_status')
    AND enumlabel = 'send_mockups'
  ) THEN
    ALTER TYPE order_status ADD VALUE IF NOT EXISTS 'send_mockups';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum 
    WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'order_status')
    AND enumlabel = 'waiting_for_customer'
  ) THEN
    ALTER TYPE order_status ADD VALUE IF NOT EXISTS 'waiting_for_customer';
  END IF;
END $$;
