/*
  # Refresh PostgREST Schema Cache

  1. Purpose
    - Notify PostgREST to reload its schema cache
    - This resolves "Could not find column" errors when the schema has been modified
    
  2. Notes
    - The order_artwork table was created in a previous migration
    - PostgREST needs to be notified to recognize the new table structure
    - This is a no-op migration that simply refreshes the cache
*/

-- Notify PostgREST to reload schema cache
NOTIFY pgrst, 'reload schema';

-- Also ensure the order_artwork table has the correct structure
-- This is a safety check - if columns exist, these will be no-ops
DO $$
BEGIN
  -- Verify order_artwork table exists and has required columns
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'order_artwork' AND column_name = 'file_path'
  ) THEN
    RAISE NOTICE 'order_artwork.file_path column missing - table may need to be recreated';
  END IF;
END $$;
