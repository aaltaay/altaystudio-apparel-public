/*
  # Add Back Print Type

  1. New Print Type
    - `Back Print` - A new artwork location option for printing on the back of apparel
    - Surcharge: $6.00
    - Placement: back only
    - Uses blank placeholder image

  2. Notes
    - This print type allows customers to have artwork printed on the back of their apparel
    - Positioned after "Large Front" in the selection order
*/

INSERT INTO print_types (type, name, surcharge, placements, image_url)
SELECT 
  'back_only',
  'Back Print',
  6.00,
  '["back"]'::jsonb,
  (SELECT image_url FROM print_types WHERE type = 'blank' LIMIT 1)
WHERE NOT EXISTS (
  SELECT 1 FROM print_types WHERE type = 'back_only'
);