-- Fix max_uses column not being added to public.coupons because of schema collision
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'coupons' AND column_name = 'max_uses'
  ) THEN
    ALTER TABLE public.coupons ADD COLUMN max_uses integer DEFAULT NULL;
  END IF;
END $$;

-- Also reload the schema cache so postgREST picks up the new column immediately
NOTIFY pgrst, 'reload schema';
