/*
  # Update Sizes Table for Extended Size Range

  1. Changes
    - Update XL size surcharge from $3.00 to $0.00
    - Add 2XL size with $6.00 surcharge
    - Add 3XL size with $7.00 surcharge
    - Add 4XL size with $8.00 surcharge
  
  2. Impact
    - XL will now display like S, M, L with no surcharge label
    - Extended size range provides options for larger sizes
    - All surcharges apply per-unit and multiply by quantity
  
  3. Notes
    - Using INSERT with ON CONFLICT to safely add new sizes
    - UPDATE to modify existing XL surcharge
    - All prices in USD
*/

-- Update XL size surcharge to $0.00
UPDATE sizes
SET surcharge = 0.00
WHERE name = 'XL';

-- Add new extended sizes
INSERT INTO sizes (name, surcharge) VALUES
  ('2XL', 6.00),
  ('3XL', 7.00),
  ('4XL', 8.00)
ON CONFLICT (name) DO UPDATE
  SET surcharge = EXCLUDED.surcharge;
