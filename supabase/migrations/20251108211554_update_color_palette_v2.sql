/*
  # Update Color Palette V2

  1. Changes
    - Clear existing colors and replace with new palette
    - Add 9 colors in visually pleasing order:
      1. Black (neutral dark)
      2. White (neutral light)
      3. Sport Grey (light neutral)
      4. Ash Grey (medium neutral)
      5. Charcoal (dark neutral)
      6. Navy Blue (dark cool)
      7. Royal Blue (bright cool)
      8. Cardinal Red (dark warm)
      9. True Red (bright warm)
  
  2. Notes
    - All colors maintain $0.00 price adjustment
    - Colors ordered: neutrals first (black/white), greys, blues, reds
    - Uses standard hex color codes for apparel
*/

-- Remove all existing colors
DELETE FROM colors;

-- Add new color palette in order
INSERT INTO colors (name, hex_code, price_adjustment)
VALUES 
  ('Black', '#000000', 0.00),
  ('White', '#FFFFFF', 0.00),
  ('Sport Grey', '#8B8B8B', 0.00),
  ('Ash Grey', '#CCCCCC', 0.00),
  ('Charcoal', '#36454F', 0.00),
  ('Navy Blue', '#000080', 0.00),
  ('Royal Blue', '#4169E1', 0.00),
  ('Cardinal Red', '#C41E3A', 0.00),
  ('True Red', '#DC143C', 0.00);