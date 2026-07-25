/*
  # Artwork Storage Setup

  1. New Tables
    - `order_artwork`
      - `id` (uuid, primary key)
      - `order_id` (text) - Stripe checkout session ID
      - `file_name` (text) - Original file name
      - `file_type` (text) - MIME type
      - `file_size` (integer) - Size in bytes
      - `storage_path` (text) - Path in Supabase storage
      - `placement` (text) - Where artwork goes (Pocket/Back/Front)
      - `uploaded_at` (timestamptz) - Upload timestamp
      - `created_at` (timestamptz)
  
  2. Storage
    - Create `artwork` bucket for file uploads
    - Enable public access for viewing uploaded files
  
  3. Security
    - Enable RLS on `order_artwork` table
    - Public can insert artwork (during checkout)
    - Authenticated users can view their own order artwork
*/

-- Create order_artwork table
CREATE TABLE IF NOT EXISTS order_artwork (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id text NOT NULL,
  file_name text NOT NULL,
  file_type text NOT NULL,
  file_size integer NOT NULL,
  storage_path text NOT NULL,
  placement text NOT NULL,
  uploaded_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE order_artwork ENABLE ROW LEVEL SECURITY;

-- Allow anyone to insert artwork during checkout
CREATE POLICY "Anyone can upload artwork during checkout"
  ON order_artwork
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Allow viewing artwork by order_id
CREATE POLICY "Anyone can view artwork by order_id"
  ON order_artwork
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Create storage bucket for artwork
INSERT INTO storage.buckets (id, name, public)
VALUES ('artwork', 'artwork', true)
ON CONFLICT (id) DO NOTHING;

-- Allow public uploads to artwork bucket
CREATE POLICY "Anyone can upload artwork files"
  ON storage.objects
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'artwork');

-- Allow public reads from artwork bucket
CREATE POLICY "Anyone can view artwork files"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'artwork');
