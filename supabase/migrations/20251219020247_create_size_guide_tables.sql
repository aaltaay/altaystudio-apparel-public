/*
  # Create Size Guide Tables

  1. New Tables
    - `garment_specs`
      - `id` (uuid, primary key)
      - `product_id` (uuid, foreign key to products table)
      - `brand_name` (text) - e.g., "Gildan"
      - `model_number` (text) - e.g., "G500"
      - `fabric_type` (text) - e.g., "100% USA Cotton"
      - `fabric_weight` (text) - e.g., "5.3 oz"
      - `fit_description` (text) - brief description of fit
      - `size_diagram_url` (text, nullable) - optional URL for size diagram image
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `size_measurements`
      - `id` (uuid, primary key)
      - `garment_spec_id` (uuid, foreign key to garment_specs)
      - `size_name` (text) - e.g., "S", "M", "L", "XL"
      - `chest_width` (text) - e.g., "18 inches"
      - `body_length` (text) - e.g., "28 inches"
      - `sleeve_length` (text, nullable) - optional for short sleeve
      - `created_at` (timestamptz)
  
  2. Security
    - Enable RLS on both tables
    - Add policy for public read access (no auth required for size guide)
    - Add policy for authenticated users with service role to manage data
*/

-- Create garment_specs table
CREATE TABLE IF NOT EXISTS garment_specs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  brand_name text NOT NULL,
  model_number text NOT NULL,
  fabric_type text NOT NULL,
  fabric_weight text NOT NULL,
  fit_description text NOT NULL,
  size_diagram_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create size_measurements table
CREATE TABLE IF NOT EXISTS size_measurements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  garment_spec_id uuid REFERENCES garment_specs(id) ON DELETE CASCADE NOT NULL,
  size_name text NOT NULL,
  chest_width text NOT NULL,
  body_length text NOT NULL,
  sleeve_length text,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE garment_specs ENABLE ROW LEVEL SECURITY;
ALTER TABLE size_measurements ENABLE ROW LEVEL SECURITY;

-- Public read access for size guide (no authentication required)
CREATE POLICY "Anyone can view garment specs"
  ON garment_specs FOR SELECT
  USING (true);

CREATE POLICY "Anyone can view size measurements"
  ON size_measurements FOR SELECT
  USING (true);

-- Service role can manage garment specs
CREATE POLICY "Service role can manage garment specs"
  ON garment_specs FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Service role can manage size measurements"
  ON size_measurements FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_garment_specs_product_id ON garment_specs(product_id);
CREATE INDEX IF NOT EXISTS idx_size_measurements_garment_spec_id ON size_measurements(garment_spec_id);
