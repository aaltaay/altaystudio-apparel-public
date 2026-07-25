/*
  # Update Pricing Structure for Products, Sizes, and Print Types

  This migration updates all pricing across the application to match the new pricing model.

  ## Changes Made

  ### 1. Product Base Prices
  - Short Sleeve (Shirt): $13.00 → $10.00
  - Long Sleeve: $16.00 → $12.00
  - Hoodie: $25.00 → $17.00

  ### 2. Print Type Surcharges
  - Blank: $0.00 (no change)
  - Pocket (Small Front): $3.00 → $4.00
  - Full Front (Large Front): $4.00 → $6.00
  - Pocket + Back (Front + Back): $6.00 → $8.00

  ### 3. Size Surcharges
  - S: $0.00 (no change)
  - M: $0.00 → $2.00
  - L: $0.00 → $2.00
  - XL: $0.00 → $2.00
  - 2XL: $6.00 (no change)
  - 3XL: $7.00 → $8.00
  - 4XL: $8.00 → $9.00

  ## Notes
  - All pricing changes take effect immediately after migration
  - Application code automatically uses these updated values
  - No frontend or backend code changes required
*/

-- Update product base prices
UPDATE products
SET base_price = 10.00
WHERE type = 'short_sleeve';

UPDATE products
SET base_price = 12.00
WHERE type = 'long_sleeve';

UPDATE products
SET base_price = 17.00
WHERE type = 'hoodie';

-- Update print type surcharges
UPDATE print_types
SET surcharge = 0.00
WHERE type = 'blank';

UPDATE print_types
SET surcharge = 4.00
WHERE type = 'pocket';

UPDATE print_types
SET surcharge = 6.00
WHERE type = 'full_front';

UPDATE print_types
SET surcharge = 8.00
WHERE type = 'pocket_back';

-- Update size surcharges
UPDATE sizes
SET surcharge = 0.00
WHERE name = 'S';

UPDATE sizes
SET surcharge = 2.00
WHERE name = 'M';

UPDATE sizes
SET surcharge = 2.00
WHERE name = 'L';

UPDATE sizes
SET surcharge = 2.00
WHERE name = 'XL';

UPDATE sizes
SET surcharge = 6.00
WHERE name = '2XL';

UPDATE sizes
SET surcharge = 8.00
WHERE name = '3XL';

UPDATE sizes
SET surcharge = 9.00
WHERE name = '4XL';