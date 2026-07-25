/*
  # Create Admin Orders Table and Order Status Enum

  1. New Types
    - `order_status` enum with workflow stages:
      - waiting_for_artwork: Customer has not uploaded design
      - artwork_uploaded: Customer uploaded successfully
      - design_review_needed: Altay Studio reviewing artwork
      - mockups_ready: Mockups created, ready to share
      - waiting_for_customer_approval: Customer reviewing mockups
      - approved_by_customer: Customer confirmed approval
      - in_production: Locked, being printed
      - ready_to_ship: Production complete
      - shipped: Order delivered
      - on_hold: Manual hold for issues

    - `production_status` enum:
      - not_started: Production not begun
      - in_production: Currently being printed
      - ready_to_ship: Production complete
      - shipped: Order shipped
      - on_hold: Production paused

  2. New Tables
    - `admin_orders`
      - `id` (uuid, primary key)
      - `checkout_session_id` (text, links to checkout_sessions)
      - `order_reference` (text, human-readable like ALT-ABC123)
      - `order_date` (timestamptz)
      - `customer_name` (text)
      - `customer_email` (text)
      - `customer_phone` (text, nullable)
      - `product_type` (text: Short Sleeve / Long Sleeve / Hoodie)
      - `quantity` (integer)
      - `color` (text)
      - `sizes` (jsonb - breakdown by size)
      - `print_location` (text)
      - `shipping_method` (text)
      - `shipping_address` (jsonb, nullable)
      - `order_status` (order_status enum)
      - `production_status` (production_status enum)
      - `sla_start_date` (timestamptz)
      - `notes` (text)
      - `total_amount` (numeric)
      - `coupon_code` (text, nullable)
      - `discount_amount` (numeric, default 0)
      - `created_at`, `updated_at` (timestamps)

  3. Security
    - Enable RLS on admin_orders table
    - Add policy for service role access only
    - No public access to admin data

  4. Indexes
    - Index on order_status for filtering
    - Index on order_date for sorting
    - Index on customer_email for lookups
    - Index on checkout_session_id for linking
*/

-- Create order status enum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_status') THEN
    CREATE TYPE order_status AS ENUM (
      'waiting_for_artwork',
      'artwork_uploaded',
      'design_review_needed',
      'mockups_ready',
      'waiting_for_customer_approval',
      'approved_by_customer',
      'in_production',
      'ready_to_ship',
      'shipped',
      'on_hold'
    );
  END IF;
END $$;

-- Create production status enum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'production_status') THEN
    CREATE TYPE production_status AS ENUM (
      'not_started',
      'in_production',
      'ready_to_ship',
      'shipped',
      'on_hold'
    );
  END IF;
END $$;

-- Create admin_orders table
CREATE TABLE IF NOT EXISTS admin_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  checkout_session_id text,
  order_reference text NOT NULL,
  order_date timestamptz NOT NULL DEFAULT now(),
  customer_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text,
  product_type text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  color text NOT NULL,
  sizes jsonb DEFAULT '{}',
  print_location text NOT NULL,
  print_type text,
  shipping_method text NOT NULL DEFAULT 'shipping',
  shipping_address jsonb,
  order_status order_status NOT NULL DEFAULT 'waiting_for_artwork',
  production_status production_status NOT NULL DEFAULT 'not_started',
  sla_start_date timestamptz NOT NULL DEFAULT now(),
  notes text DEFAULT '',
  total_amount numeric(10, 2) NOT NULL DEFAULT 0,
  coupon_code text,
  discount_amount numeric(10, 2) DEFAULT 0,
  special_instructions text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT admin_orders_order_reference_unique UNIQUE (order_reference)
);

-- Enable RLS
ALTER TABLE admin_orders ENABLE ROW LEVEL SECURITY;

-- Create policy for service role only (admin access)
CREATE POLICY "Service role can manage admin_orders"
  ON admin_orders
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_admin_orders_status ON admin_orders(order_status);
CREATE INDEX IF NOT EXISTS idx_admin_orders_date ON admin_orders(order_date DESC);
CREATE INDEX IF NOT EXISTS idx_admin_orders_email ON admin_orders(customer_email);
CREATE INDEX IF NOT EXISTS idx_admin_orders_checkout_session ON admin_orders(checkout_session_id);
CREATE INDEX IF NOT EXISTS idx_admin_orders_production_status ON admin_orders(production_status);

-- Create function to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_admin_orders_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS admin_orders_updated_at ON admin_orders;
CREATE TRIGGER admin_orders_updated_at
  BEFORE UPDATE ON admin_orders
  FOR EACH ROW
  EXECUTE FUNCTION update_admin_orders_updated_at();

-- Create function to generate order reference
CREATE OR REPLACE FUNCTION generate_order_reference()
RETURNS text AS $$
DECLARE
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result text := 'ALT-';
  i integer;
BEGIN
  FOR i IN 1..6 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$ LANGUAGE plpgsql;