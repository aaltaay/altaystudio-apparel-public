/*
  # Create Store Products Table and Add Order Type

  1. New Tables
    - `store_products`
      - `id` (uuid, primary key)
      - `slug` (text, unique) - URL-friendly identifier
      - `title` (text) - Product display name
      - `description` (text) - Product description
      - `material_info` (text) - Material and care information
      - `base_price` (numeric) - Price in dollars
      - `images` (jsonb) - Array of image URLs
      - `available_sizes` (jsonb) - Array of available sizes with optional price adjustments
      - `available_colors` (jsonb) - Array of available colors
      - `is_active` (boolean) - Whether product is visible in store
      - `sort_order` (integer) - Display order
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Modified Tables
    - `admin_orders`
      - Add `order_type` column ('custom' or 'store')
      - Add `store_product_id` nullable foreign key

  3. Security
    - Enable RLS on `store_products` table
    - Public read access for active products
    - Service role full access for admin operations
*/

-- Create store_products table
CREATE TABLE IF NOT EXISTS store_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  description text,
  material_info text,
  base_price numeric(10,2) NOT NULL DEFAULT 0,
  images jsonb DEFAULT '[]'::jsonb,
  available_sizes jsonb DEFAULT '[{"size": "S", "surcharge": 0}, {"size": "M", "surcharge": 0}, {"size": "L", "surcharge": 0}, {"size": "XL", "surcharge": 0}, {"size": "2XL", "surcharge": 2}, {"size": "3XL", "surcharge": 3}, {"size": "4XL", "surcharge": 4}]'::jsonb,
  available_colors jsonb DEFAULT '[{"name": "Black", "hex": "#000000"}]'::jsonb,
  is_active boolean DEFAULT true,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS on store_products
ALTER TABLE store_products ENABLE ROW LEVEL SECURITY;

-- Public can read active products
CREATE POLICY "Anyone can read active store products"
  ON store_products
  FOR SELECT
  USING (is_active = true);

-- Service role has full access
CREATE POLICY "Service role has full access to store products"
  ON store_products
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Add order_type column to admin_orders
ALTER TABLE admin_orders ADD COLUMN IF NOT EXISTS order_type text DEFAULT 'custom';

-- Add store_product_id column to admin_orders
ALTER TABLE admin_orders ADD COLUMN IF NOT EXISTS store_product_id uuid REFERENCES store_products(id);

-- Create index on order_type for filtering
CREATE INDEX IF NOT EXISTS idx_admin_orders_order_type ON admin_orders(order_type);

-- Create index on store_products slug for lookups
CREATE INDEX IF NOT EXISTS idx_store_products_slug ON store_products(slug);

-- Create index on store_products is_active for filtering
CREATE INDEX IF NOT EXISTS idx_store_products_active ON store_products(is_active) WHERE is_active = true;