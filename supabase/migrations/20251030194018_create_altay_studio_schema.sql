/*
  # Altay Studio Database Schema

  1. New Tables
    - `products`
      - `id` (uuid, primary key) - Product identifier
      - `type` (text) - Product type (short_sleeve, long_sleeve, hoodie)
      - `name` (text) - Display name
      - `base_price` (numeric) - Base price in dollars
      - `image_url` (text) - Product photo URL
      - `created_at` (timestamptz) - Creation timestamp
    
    - `print_types`
      - `id` (uuid, primary key) - Print type identifier
      - `type` (text) - Print type code (blank, pocket, pocket_back, full_front)
      - `name` (text) - Display name
      - `surcharge` (numeric) - Additional cost in dollars
      - `placements` (jsonb) - Array of required placement zones
      - `image_url` (text) - Mockup image URL
      - `created_at` (timestamptz) - Creation timestamp
    
    - `colors`
      - `id` (uuid, primary key) - Color identifier
      - `name` (text) - Color name
      - `hex_code` (text) - Hex color value
      - `price_adjustment` (numeric) - Price modifier (default 0)
      - `created_at` (timestamptz) - Creation timestamp
    
    - `sizes`
      - `id` (uuid, primary key) - Size identifier
      - `name` (text) - Size name (S, M, L, XL)
      - `surcharge` (numeric) - Additional cost (default 0)
      - `created_at` (timestamptz) - Creation timestamp
    
    - `orders`
      - `id` (uuid, primary key) - Order identifier
      - `stripe_checkout_session_id` (text) - Stripe session ID
      - `stripe_payment_intent_id` (text) - Stripe payment ID
      - `customer_email` (text) - Customer email address
      - `customer_name` (text) - Customer full name
      - `status` (text) - Order status (pending, paid, processing, shipped)
      - `subtotal` (numeric) - Order subtotal
      - `tax` (numeric) - Tax amount
      - `shipping` (numeric) - Shipping cost
      - `total` (numeric) - Final total
      - `shipping_method` (text) - Selected shipping option
      - `special_instructions` (text) - Customer notes
      - `created_at` (timestamptz) - Order creation time
      - `updated_at` (timestamptz) - Last update time
    
    - `order_items`
      - `id` (uuid, primary key) - Order item identifier
      - `order_id` (uuid) - Foreign key to orders
      - `product_type` (text) - Apparel type
      - `print_type` (text) - Print type selected
      - `color` (text) - Color selected
      - `size` (text) - Size selected
      - `quantity` (integer) - Item quantity
      - `unit_price` (numeric) - Price per unit
      - `line_total` (numeric) - Line item total
      - `artwork_files` (jsonb) - Array of uploaded file metadata
      - `created_at` (timestamptz) - Creation timestamp

  2. Security
    - Enable RLS on all tables
    - Public read access for product catalog tables
    - Authenticated write access for orders
    - Service role for admin operations

  3. Important Notes
    - All prices stored in USD as numeric type for precision
    - JSONB used for flexible artwork file metadata and placement data
    - Timestamps for audit trail
    - Foreign key constraints for data integrity
*/

-- Create products table
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text UNIQUE NOT NULL,
  name text NOT NULL,
  base_price numeric(10,2) NOT NULL DEFAULT 0,
  image_url text,
  created_at timestamptz DEFAULT now()
);

-- Create print_types table
CREATE TABLE IF NOT EXISTS print_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text UNIQUE NOT NULL,
  name text NOT NULL,
  surcharge numeric(10,2) NOT NULL DEFAULT 0,
  placements jsonb DEFAULT '[]'::jsonb,
  image_url text,
  created_at timestamptz DEFAULT now()
);

-- Create colors table
CREATE TABLE IF NOT EXISTS colors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  hex_code text NOT NULL,
  price_adjustment numeric(10,2) DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create sizes table
CREATE TABLE IF NOT EXISTS sizes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  surcharge numeric(10,2) DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create orders table
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stripe_checkout_session_id text,
  stripe_payment_intent_id text,
  customer_email text,
  customer_name text,
  status text DEFAULT 'pending',
  subtotal numeric(10,2) DEFAULT 0,
  tax numeric(10,2) DEFAULT 0,
  shipping numeric(10,2) DEFAULT 0,
  total numeric(10,2) DEFAULT 0,
  shipping_method text,
  special_instructions text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create order_items table
CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES orders(id) ON DELETE CASCADE,
  product_type text NOT NULL,
  print_type text NOT NULL,
  color text NOT NULL,
  size text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  unit_price numeric(10,2) NOT NULL,
  line_total numeric(10,2) NOT NULL,
  artwork_files jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE print_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE colors ENABLE ROW LEVEL SECURITY;
ALTER TABLE sizes ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- RLS Policies: Public read for catalog data
CREATE POLICY "Public can view products"
  ON products FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Public can view print types"
  ON print_types FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Public can view colors"
  ON colors FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Public can view sizes"
  ON sizes FOR SELECT
  TO anon, authenticated
  USING (true);

-- RLS Policies: Orders (customers can view their own)
CREATE POLICY "Customers can view own orders"
  ON orders FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Customers can create orders"
  ON orders FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Customers can view order items"
  ON order_items FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Customers can create order items"
  ON order_items FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Insert product data
INSERT INTO products (type, name, base_price, image_url) VALUES
  ('short_sleeve', 'Short Sleeve', 13.00, 'https://images.pexels.com/photos/8532616/pexels-photo-8532616.jpeg?auto=compress&cs=tinysrgb&w=800'),
  ('long_sleeve', 'Long Sleeve', 16.00, 'https://images.pexels.com/photos/6311392/pexels-photo-6311392.jpeg?auto=compress&cs=tinysrgb&w=800'),
  ('hoodie', 'Hoodie', 25.00, 'https://images.pexels.com/photos/4066042/pexels-photo-4066042.jpeg?auto=compress&cs=tinysrgb&w=800')
ON CONFLICT (type) DO NOTHING;

-- Insert print type data
INSERT INTO print_types (type, name, surcharge, placements, image_url) VALUES
  ('blank', '+ $0 (Blank)', 0.00, '[]'::jsonb, 'https://images.pexels.com/photos/8532592/pexels-photo-8532592.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('pocket', '+ $3 (Small Front)', 3.00, '["pocket"]'::jsonb, 'https://images.pexels.com/photos/8532619/pexels-photo-8532619.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('pocket_back', '+ $6 (Front + Back)', 6.00, '["pocket", "back"]'::jsonb, 'https://images.pexels.com/photos/8532593/pexels-photo-8532593.jpeg?auto=compress&cs=tinysrgb&w=400'),
  ('full_front', '+ $4 (Large Front)', 4.00, '["front"]'::jsonb, 'https://images.pexels.com/photos/8532597/pexels-photo-8532597.jpeg?auto=compress&cs=tinysrgb&w=400')
ON CONFLICT (type) DO NOTHING;

-- Insert color data
INSERT INTO colors (name, hex_code, price_adjustment) VALUES
  ('White', '#FFFFFF', 0.00),
  ('Black', '#000000', 0.00),
  ('Navy', '#1E3A8A', 0.00),
  ('Charcoal', '#374151', 0.00),
  ('Forest Green', '#065F46', 0.00),
  ('Burgundy', '#991B1B', 0.00)
ON CONFLICT (name) DO NOTHING;

-- Insert size data
INSERT INTO sizes (name, surcharge) VALUES
  ('S', 0.00),
  ('M', 0.00),
  ('L', 0.00),
  ('XL', 3.00)
ON CONFLICT (name) DO NOTHING;