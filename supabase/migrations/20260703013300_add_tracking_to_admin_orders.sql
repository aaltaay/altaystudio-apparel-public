-- Add tracking columns to admin_orders table
ALTER TABLE public.admin_orders 
  ADD COLUMN IF NOT EXISTS tracking_number text,
  ADD COLUMN IF NOT EXISTS carrier text DEFAULT 'USPS',
  ADD COLUMN IF NOT EXISTS tracking_url text;

-- Create index on tracking_number for lookups
CREATE INDEX IF NOT EXISTS idx_admin_orders_tracking_number ON public.admin_orders(tracking_number);
