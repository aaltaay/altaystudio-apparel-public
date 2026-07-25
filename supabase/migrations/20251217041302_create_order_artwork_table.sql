/*
  # Create Order Artwork Table

  1. New Tables
    - `order_artwork`
      - `id` (uuid, primary key)
      - `order_id` (uuid, foreign key to admin_orders)
      - `file_type` (text: customer_upload / mockup)
      - `storage_path` (text, storage path in Supabase)
      - `file_name` (text, original filename)
      - `file_size` (bigint, file size in bytes)
      - `mime_type` (text)
      - `placement` (text: front / back / pocket / etc)
      - `uploaded_by` (text: customer / admin)
      - `uploaded_at` (timestamptz)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on order_artwork table
    - Add policy for service role access only

  3. Indexes
    - Index on order_id for lookups
    - Index on file_type for filtering
*/

-- Create order_artwork table
CREATE TABLE IF NOT EXISTS order_artwork (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES admin_orders(id) ON DELETE CASCADE,
  file_type text NOT NULL CHECK (file_type IN ('customer_upload', 'mockup')),
  storage_path text NOT NULL,
  file_name text NOT NULL,
  file_size bigint,
  mime_type text,
  placement text DEFAULT 'front',
  uploaded_by text NOT NULL DEFAULT 'customer' CHECK (uploaded_by IN ('customer', 'admin')),
  uploaded_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE order_artwork ENABLE ROW LEVEL SECURITY;

-- Create policy for service role only
CREATE POLICY "Service role can manage order_artwork"
  ON order_artwork
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_order_artwork_order_id ON order_artwork(order_id);
CREATE INDEX IF NOT EXISTS idx_order_artwork_file_type ON order_artwork(file_type);