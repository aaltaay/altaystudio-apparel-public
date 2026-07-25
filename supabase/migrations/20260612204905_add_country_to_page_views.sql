-- Add country column to page_views table
ALTER TABLE page_views ADD COLUMN IF NOT EXISTS country text;

-- Create an index on country to speed up analytics queries
CREATE INDEX IF NOT EXISTS idx_page_views_country ON page_views(country);
