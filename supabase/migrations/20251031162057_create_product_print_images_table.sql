/*
  # Create Product Print Type Images Table
  
  1. New Tables
    - `product_print_images`
      - `id` (uuid, primary key) - Unique identifier
      - `product_id` (uuid, foreign key) - References products table (Short Sleeve, Long Sleeve, Hoodie)
      - `print_type_id` (uuid, foreign key) - References print_types table (blank, pocket, full_front, pocket_back)
      - `image_url` (text) - URL to the product image for this combination
      - `created_at` (timestamptz) - Timestamp of creation
      - `updated_at` (timestamptz) - Timestamp of last update
      
  2. Security
    - Enable RLS on `product_print_images` table
    - Add policy for public read access (anyone can view product images)
    - Add policy for authenticated users to manage images
    
  3. Constraints
    - Unique constraint on (product_id, print_type_id) to prevent duplicates
    - Foreign key constraints to ensure data integrity
    
  4. Important Notes
    - This table creates a matrix of all product + print type combinations
    - Each combination has its own image URL
    - Makes it easy to add new products or print types without schema changes
    - Images are managed independently per combination
*/

-- Create the product_print_images table
CREATE TABLE IF NOT EXISTS product_print_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  print_type_id uuid NOT NULL REFERENCES print_types(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(product_id, print_type_id)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_product_print_images_lookup 
  ON product_print_images(product_id, print_type_id);

-- Enable RLS
ALTER TABLE product_print_images ENABLE ROW LEVEL SECURITY;

-- Public can view all product images
CREATE POLICY "Public can view product images"
  ON product_print_images
  FOR SELECT
  TO public
  USING (true);

-- Authenticated users can insert product images
CREATE POLICY "Authenticated users can insert product images"
  ON product_print_images
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Authenticated users can update product images
CREATE POLICY "Authenticated users can update product images"
  ON product_print_images
  FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Authenticated users can delete product images
CREATE POLICY "Authenticated users can delete product images"
  ON product_print_images
  FOR DELETE
  TO authenticated
  USING (true);

-- Create function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_product_print_images_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
DROP TRIGGER IF EXISTS update_product_print_images_timestamp ON product_print_images;
CREATE TRIGGER update_product_print_images_timestamp
  BEFORE UPDATE ON product_print_images
  FOR EACH ROW
  EXECUTE FUNCTION update_product_print_images_updated_at();
