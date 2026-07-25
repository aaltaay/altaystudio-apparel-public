/*
  # Add New Order Status Enum Values

  This migration adds new enum values to support the simplified 5-stage workflow.
  
  ## New Status Values Added
  - order_received: Order placed successfully (auto-complete on checkout)
  - mockups_pending: Admin preparing design mockups
  - waiting_for_approval: Mockups sent, awaiting customer review
  - approved: Customer approved the design

  ## Notes
  - Old enum values are preserved for backwards compatibility
  - Data migration will happen in a subsequent migration
*/

-- Add new enum values to order_status type
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'order_received' AND enumtypid = 'order_status'::regtype) THEN
    ALTER TYPE order_status ADD VALUE 'order_received';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'mockups_pending' AND enumtypid = 'order_status'::regtype) THEN
    ALTER TYPE order_status ADD VALUE 'mockups_pending';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'waiting_for_approval' AND enumtypid = 'order_status'::regtype) THEN
    ALTER TYPE order_status ADD VALUE 'waiting_for_approval';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumlabel = 'approved' AND enumtypid = 'order_status'::regtype) THEN
    ALTER TYPE order_status ADD VALUE 'approved';
  END IF;
END $$;