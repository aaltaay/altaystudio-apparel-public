/*
  # Add 3 new products: Women's V-Neck, Hat, Tote Bag

  1. New Products
    - `Women's V-Neck` - type: womens_vneck, base_price: $10.00, has_sizes: true, sort_order: 3
    - `Hat` - type: hat, base_price: $8.00, has_sizes: false, sort_order: 4
    - `Tote Bag` - type: tote_bag, base_price: $6.00, has_sizes: false, sort_order: 5

  2. Notes
    - Uses ON CONFLICT on the `type` column to ensure idempotency
    - Image URLs left null until product images are uploaded via admin
*/

INSERT INTO products (type, name, base_price, has_sizes, sort_order)
VALUES
  ('womens_vneck', 'Women''s V-Neck', 10.00, true, 3),
  ('hat', 'Hat', 8.00, false, 4),
  ('tote_bag', 'Tote Bag', 6.00, false, 5)
ON CONFLICT (type) DO NOTHING;
