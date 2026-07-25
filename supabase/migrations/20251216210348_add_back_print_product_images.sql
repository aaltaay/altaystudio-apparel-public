/*
  # Add Back Print Product Images

  1. Changes
    - Add product-specific mockup images for the "Back Print" print type
    - Links each product (T-Shirt, Hoodie, Long Sleeve) to their respective back print mockup image

  2. New Records in product_print_images
    - Short Sleeve (T-Shirt) -> /shirt_back_writing.png
    - Hoodie -> /hoodie_back_writing.png
    - Long Sleeve -> /long_sleeve_back_writing.png

  3. Notes
    - Uses ON CONFLICT to avoid duplicate entries
    - Images are stored in the public folder and referenced by relative path
    - The PrintTypeSelector component will automatically display the correct image based on selected product
*/

INSERT INTO product_print_images (product_id, print_type_id, image_url)
SELECT 
  p.id,
  pt.id,
  '/shirt_back_writing.png'
FROM products p, print_types pt
WHERE p.type = 'short_sleeve' AND pt.type = 'back_only'
ON CONFLICT (product_id, print_type_id) DO UPDATE SET image_url = EXCLUDED.image_url;

INSERT INTO product_print_images (product_id, print_type_id, image_url)
SELECT 
  p.id,
  pt.id,
  '/hoodie_back_writing.png'
FROM products p, print_types pt
WHERE p.type = 'hoodie' AND pt.type = 'back_only'
ON CONFLICT (product_id, print_type_id) DO UPDATE SET image_url = EXCLUDED.image_url;

INSERT INTO product_print_images (product_id, print_type_id, image_url)
SELECT 
  p.id,
  pt.id,
  '/long_sleeve_back_writing.png'
FROM products p, print_types pt
WHERE p.type = 'long_sleeve' AND pt.type = 'back_only'
ON CONFLICT (product_id, print_type_id) DO UPDATE SET image_url = EXCLUDED.image_url;