/*
  # Fix order_artwork schema for admin_orders relationship

  1. Changes
    - Clear incompatible legacy data from order_artwork
    - Change order_id column from text to uuid type
    - Add foreign key constraint to admin_orders table
    - Add index for join performance
    
  2. Notes
    - Legacy artwork records used checkout session IDs instead of order UUIDs
    - This migration enables PostgREST to detect the relationship for joins
*/

-- Clear all existing records since they have incompatible order_id formats
TRUNCATE TABLE order_artwork;

-- Change the column type from text to uuid
ALTER TABLE order_artwork 
ALTER COLUMN order_id TYPE uuid USING NULL;

-- Make order_id NOT NULL
ALTER TABLE order_artwork
ALTER COLUMN order_id SET NOT NULL;

-- Add the foreign key constraint
ALTER TABLE order_artwork
ADD CONSTRAINT order_artwork_order_id_fkey 
FOREIGN KEY (order_id) REFERENCES admin_orders(id) ON DELETE CASCADE;

-- Create index for better join performance
CREATE INDEX IF NOT EXISTS idx_order_artwork_order_id ON order_artwork(order_id);