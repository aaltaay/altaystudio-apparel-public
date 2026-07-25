/*
  # Create Page Views Table for Analytics Tracking

  1. New Tables
    - `page_views`
      - `id` (uuid, primary key)
      - `session_id` (text) - browser session identifier
      - `page_url` (text) - the page visited
      - `referrer` (text, nullable) - where the visitor came from
      - `utm_source` (text, nullable) - UTM source parameter
      - `utm_medium` (text, nullable) - UTM medium parameter
      - `utm_campaign` (text, nullable) - UTM campaign parameter
      - `utm_term` (text, nullable) - UTM term parameter
      - `utm_content` (text, nullable) - UTM content parameter
      - `user_agent` (text, nullable) - browser user agent
      - `created_at` (timestamptz) - when the page view occurred

  2. Security
    - Enable RLS on `page_views` table
    - Add policy for anonymous users to insert page views (tracking)
    - Add policy for service role to read all data (admin analytics)

  3. Indexes
    - Index on created_at for date range queries
    - Index on session_id for session grouping
    - Index on utm_campaign for campaign analytics
*/

CREATE TABLE IF NOT EXISTS page_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  page_url text NOT NULL,
  referrer text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_term text,
  utm_content text,
  user_agent text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE page_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert page views for tracking"
  ON page_views
  FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Service role can read all page views"
  ON page_views
  FOR SELECT
  TO service_role
  USING (true);

CREATE INDEX IF NOT EXISTS idx_page_views_created_at ON page_views(created_at);
CREATE INDEX IF NOT EXISTS idx_page_views_session_id ON page_views(session_id);
CREATE INDEX IF NOT EXISTS idx_page_views_utm_campaign ON page_views(utm_campaign);
CREATE INDEX IF NOT EXISTS idx_page_views_utm_source ON page_views(utm_source);