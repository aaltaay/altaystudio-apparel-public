-- Add category column to store_products table
ALTER TABLE public.store_products ADD COLUMN IF NOT EXISTS category text;

-- Create index on category for faster filtering
CREATE INDEX IF NOT EXISTS idx_store_products_category ON public.store_products(category);
