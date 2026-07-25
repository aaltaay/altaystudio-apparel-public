/*
  # Add has_sizes and sort_order to products table

  1. Modified Tables
    - `products`
      - `has_sizes` (boolean, default true) - Whether product requires size selection
      - `sort_order` (integer, default 0) - Display order in the UI

  2. Data Updates
    - Set sort_order for existing products (Short Sleeve=0, Long Sleeve=1, Hoodie=2)
    - All existing products keep has_sizes=true (default)

  3. Important Notes
    - Products with has_sizes=false will use a single "One Size" quantity picker
    - sort_order controls display order in the garment carousel
*/

ALTER TABLE products ADD COLUMN IF NOT EXISTS has_sizes boolean NOT NULL DEFAULT true;
ALTER TABLE products ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;

UPDATE products SET sort_order = 0 WHERE type = 'short_sleeve';
UPDATE products SET sort_order = 1 WHERE type = 'long_sleeve';
UPDATE products SET sort_order = 2 WHERE type = 'hoodie';
