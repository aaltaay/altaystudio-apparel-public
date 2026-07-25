/*
  # Migrate Orders to New 5-Stage Status Workflow

  This migration updates existing orders to use the new simplified status values.

  ## Status Mapping
  - waiting_for_artwork -> order_received
  - artwork_uploaded -> order_received  
  - design_review_needed -> mockups_pending
  - mockups_ready -> mockups_pending
  - waiting_for_customer_approval -> waiting_for_approval
  - approved_by_customer -> approved
  - ready_to_ship -> shipped
  - in_production, shipped, on_hold -> unchanged

  ## New Default
  - New orders default to 'order_received' status

  ## Workflow Documentation
  The new 5-stage workflow:
  1. Order Received (green/complete) - Auto-set on checkout
  2. Mockups Pending - Admin uploads design mockups
  3. Waiting for Approval - Customer reviews mockups
  4. Approved -> In Production - Customer approved, printing begins
  5. Shipped - Order complete
  
  On Hold can be applied at any stage (shown in red)
*/

-- Migrate existing orders to new status values
UPDATE admin_orders 
SET order_status = 'order_received'
WHERE order_status IN ('waiting_for_artwork', 'artwork_uploaded');

UPDATE admin_orders 
SET order_status = 'mockups_pending'
WHERE order_status IN ('design_review_needed', 'mockups_ready');

UPDATE admin_orders 
SET order_status = 'waiting_for_approval'
WHERE order_status = 'waiting_for_customer_approval';

UPDATE admin_orders 
SET order_status = 'approved'
WHERE order_status = 'approved_by_customer';

UPDATE admin_orders 
SET order_status = 'shipped'
WHERE order_status = 'ready_to_ship';

-- Update the default value for new orders
ALTER TABLE admin_orders 
ALTER COLUMN order_status SET DEFAULT 'order_received';

-- Add documentation comment
COMMENT ON COLUMN admin_orders.order_status IS 'Order workflow: order_received -> mockups_pending -> waiting_for_approval -> approved -> in_production -> shipped. on_hold can be set at any stage (shown in red).';