/*
  # Create Store Products Storage Bucket

  1. New Storage Bucket
    - `store-products` bucket for product images
    - Public access enabled for serving images directly

  2. Security
    - Public read access for all images (products are public)
    - Service role access for upload/delete operations
*/

INSERT INTO storage.buckets (id, name, public)
VALUES ('store-products', 'store-products', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public can view store product images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'store-products');

CREATE POLICY "Service role can manage store product images"
ON storage.objects FOR ALL
TO service_role
USING (bucket_id = 'store-products')
WITH CHECK (bucket_id = 'store-products');
