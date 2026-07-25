/*
  # Add Line Items Column to Admin Orders

  1. Changes
    - Add `line_items` JSONB column to store complete cart breakdown
    - This captures ALL items with their individual details:
      - product type, color, sizes, quantities, print location
    - Enables accurate order tracking for multi-item orders
    - Keeps existing summary fields for backward compatibility

  2. Important Notes
    - line_items stores the complete cart data as an array of objects
    - Each object contains: productName, printType, color, size, quantity, sizeQuantities, notes
    - Existing orders will have NULL line_items (backward compatible)
    - New orders will populate this field with complete cart data
*/

-- Add line_items column to admin_orders table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'admin_orders' AND column_name = 'line_items'
  ) THEN
    ALTER TABLE admin_orders ADD COLUMN line_items jsonb;
  END IF;
END $$;

-- Add comment explaining the column purpose
-- COMMENT ON COLUMN admin_orders.line_items IS 'Complete cart breakdown with all items, their sizes, quantities, and print details';
