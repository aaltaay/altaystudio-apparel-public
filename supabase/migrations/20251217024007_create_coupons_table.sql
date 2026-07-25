/*
  # Create Coupons Table for Discount Code Management

  1. New Tables
    - `coupons`
      - `id` (uuid, primary key) - Unique identifier
      - `code` (text, unique) - Coupon code (stored uppercase)
      - `discount_type` (text) - Type of discount: 'free' for 100% off everything
      - `is_active` (boolean) - Whether coupon is currently usable
      - `usage_count` (integer) - Tracks total uses for analytics
      - `description` (text) - Internal description of coupon purpose
      - `created_at` (timestamptz) - Creation timestamp
      - `updated_at` (timestamptz) - Last update timestamp

  2. Security
    - Enable RLS on coupons table
    - Allow anon users to read active coupons for validation
    - Service role has full access for management

  3. Initial Data
    - Insert ALTAYSTUDIO coupon with discount_type='free' (unlimited uses, 100% off)
*/

-- Create coupons table
CREATE TABLE IF NOT EXISTS coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  discount_type text NOT NULL DEFAULT 'free',
  is_active boolean NOT NULL DEFAULT true,
  usage_count integer NOT NULL DEFAULT 0,
  description text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create index for fast code lookups
CREATE INDEX IF NOT EXISTS idx_coupons_code ON coupons(code);
CREATE INDEX IF NOT EXISTS idx_coupons_active ON coupons(is_active) WHERE is_active = true;

-- Enable RLS
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Service role has full access
CREATE POLICY "Service role has full access to coupons"
  ON coupons FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Anonymous users can read active coupons for validation
CREATE POLICY "Allow anon to read active coupons"
  ON coupons FOR SELECT
  TO anon
  USING (is_active = true);

-- Authenticated users can read active coupons
CREATE POLICY "Allow authenticated to read active coupons"
  ON coupons FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Trigger for updated_at
CREATE TRIGGER update_coupons_updated_at
  BEFORE UPDATE ON coupons
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert the ALTAYSTUDIO coupon (free, unlimited uses)
INSERT INTO coupons (code, discount_type, is_active, description)
VALUES ('ALTAYSTUDIO', 'free', true, 'Complimentary order coupon - 100% off everything including shipping')
ON CONFLICT (code) DO NOTHING;
