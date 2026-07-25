/*
  # Update Color Palette

  1. Changes
    - Remove existing colors: Burgundy, Charcoal, Forest Green
    - Add new colors: Sport Grey, Royal Blue
    - Keep existing: Black, White, Navy
  
  2. Notes
    - All colors maintain $0.00 price adjustment
    - Uses standard hex color codes
*/

-- Remove old colors that are no longer needed
DELETE FROM colors WHERE name IN ('Burgundy', 'Charcoal', 'Forest Green');

-- Add new colors if they don't exist
INSERT INTO colors (name, hex_code, price_adjustment)
VALUES 
  ('Sport Grey', '#8B8B8B', 0.00),
  ('Royal Blue', '#0047AB', 0.00)
ON CONFLICT (name) DO NOTHING;