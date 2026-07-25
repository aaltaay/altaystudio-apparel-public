/*
  # Create Stores Table for Multi-Store Support

  1. New Tables
    - `stores`
      - `id` (uuid, primary key)
      - `slug` (text, unique) - URL-friendly identifier for the store (e.g., "tnznt")
      - `name` (text) - Display name for the store
      - `description` (text) - Optional store description
      - `logo_url` (text) - Optional logo URL
      - `primary_color` (text) - Brand color for theming (e.g., "#FF5733")
      - `is_active` (boolean) - Whether store is publicly accessible
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Modified Tables
    - `store_products`
      - Add `store_id` (uuid, foreign key to stores) - nullable initially to support existing products

    - `admin_orders`
      - Add `store_id` (uuid, foreign key to stores) - tracks which store the order originated from

  3. Security
    - Enable RLS on `stores` table
    - Public read access for active stores
    - Service role full access for admin operations

  4. Reserved Slugs
    - Prevents stores from using reserved URL paths like 'admin', 'checkout', 'order', etc.
*/

-- Create stores table
CREATE TABLE IF NOT EXISTS stores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  description text,
  logo_url text,
  primary_color text DEFAULT '#2563eb',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create reserved slugs check function
CREATE OR REPLACE FUNCTION check_reserved_slug()
RETURNS TRIGGER AS $$
DECLARE
  reserved_slugs text[] := ARRAY[
    'admin', 'checkout', 'order', 'store', 'size-guide', 'returns', 
    'secure-payment', 'privacy', 'terms', 'contact', 'customer-confidence',
    'order_assistant', 'shop', 'api', 'functions', 'auth', 'storage',
    'dashboard', 'email-test', 'login', 'signup', 'reset-password'
  ];
BEGIN
  IF NEW.slug = ANY(reserved_slugs) THEN
    RAISE EXCEPTION 'The slug "%" is reserved and cannot be used for a store', NEW.slug;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to check reserved slugs on insert/update
DROP TRIGGER IF EXISTS check_store_slug_reserved ON stores;
CREATE TRIGGER check_store_slug_reserved
  BEFORE INSERT OR UPDATE ON stores
  FOR EACH ROW
  EXECUTE FUNCTION check_reserved_slug();

-- Enable RLS on stores
ALTER TABLE stores ENABLE ROW LEVEL SECURITY;

-- Public can read active stores
CREATE POLICY "Anyone can read active stores"
  ON stores
  FOR SELECT
  USING (is_active = true);

-- Service role has full access
CREATE POLICY "Service role has full access to stores"
  ON stores
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Create indexes for stores
CREATE INDEX IF NOT EXISTS idx_stores_slug ON stores(slug);
CREATE INDEX IF NOT EXISTS idx_stores_active ON stores(is_active) WHERE is_active = true;

-- Add store_id column to store_products
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'store_products' AND column_name = 'store_id'
  ) THEN
    ALTER TABLE store_products ADD COLUMN store_id uuid REFERENCES stores(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Create index on store_products.store_id
CREATE INDEX IF NOT EXISTS idx_store_products_store_id ON store_products(store_id);

-- Add store_id column to admin_orders for tracking
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'admin_orders' AND column_name = 'store_id'
  ) THEN
    ALTER TABLE admin_orders ADD COLUMN store_id uuid REFERENCES stores(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Create index on admin_orders.store_id
CREATE INDEX IF NOT EXISTS idx_admin_orders_store_id ON admin_orders(store_id);

-- Update store_products RLS to include store context
DROP POLICY IF EXISTS "Anyone can read active store products" ON store_products;
CREATE POLICY "Anyone can read active store products"
  ON store_products
  FOR SELECT
  USING (
    is_active = true 
    AND (
      store_id IS NULL 
      OR EXISTS (SELECT 1 FROM stores WHERE stores.id = store_products.store_id AND stores.is_active = true)
    )
  );
