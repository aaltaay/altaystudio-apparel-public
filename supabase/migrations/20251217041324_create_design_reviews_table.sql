/*
  # Create Design Reviews Table

  1. New Tables
    - `design_reviews`
      - `id` (uuid, primary key)
      - `order_id` (uuid, foreign key to admin_orders)
      - `file_quality` (text: good / needs_fix)
      - `issues` (jsonb array: resolution_too_low, transparency_issues, size_problems, color_mode_wrong, other)
      - `issue_details` (text, required when file_quality is needs_fix)
      - `customer_contacted` (boolean)
      - `last_contact_date` (timestamptz, nullable)
      - `contact_method` (text: email / phone / sms)
      - `mockups_shared` (boolean, whether mockups have been sent to customer)
      - `mockups_shared_date` (timestamptz, nullable)
      - `customer_approval_date` (timestamptz, nullable)
      - `internal_notes` (text)
      - `reviewed_by` (text)
      - `reviewed_at` (timestamptz)
      - `created_at`, `updated_at` (timestamps)

  2. Security
    - Enable RLS on design_reviews table
    - Add policy for service role access only

  3. Indexes
    - Index on order_id for lookups
    - Index on file_quality for filtering
*/

-- Create design_reviews table
CREATE TABLE IF NOT EXISTS design_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES admin_orders(id) ON DELETE CASCADE,
  file_quality text CHECK (file_quality IN ('good', 'needs_fix')),
  issues jsonb DEFAULT '[]',
  issue_details text,
  customer_contacted boolean DEFAULT false,
  last_contact_date timestamptz,
  contact_method text CHECK (contact_method IS NULL OR contact_method IN ('email', 'phone', 'sms')),
  mockups_shared boolean DEFAULT false,
  mockups_shared_date timestamptz,
  customer_approval_date timestamptz,
  internal_notes text DEFAULT '',
  reviewed_by text,
  reviewed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT design_reviews_order_unique UNIQUE (order_id)
);

-- Enable RLS
ALTER TABLE design_reviews ENABLE ROW LEVEL SECURITY;

-- Create policy for service role only
CREATE POLICY "Service role can manage design_reviews"
  ON design_reviews
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_design_reviews_order_id ON design_reviews(order_id);
CREATE INDEX IF NOT EXISTS idx_design_reviews_file_quality ON design_reviews(file_quality);
CREATE INDEX IF NOT EXISTS idx_design_reviews_customer_contacted ON design_reviews(customer_contacted);

-- Create trigger for updated_at
CREATE OR REPLACE FUNCTION update_design_reviews_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS design_reviews_updated_at ON design_reviews;
CREATE TRIGGER design_reviews_updated_at
  BEFORE UPDATE ON design_reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_design_reviews_updated_at();