/*
  # Create leads table for ad-funnel email capture

  1. New Tables
    - `leads`
      - `id` (uuid, primary key)
      - `email` (text, unique, not null) - captured email address
      - `source` (text, default 'landing_page') - where the lead came from
      - `utm_source` (text, nullable) - ad platform attribution
      - `utm_medium` (text, nullable) - traffic medium
      - `utm_campaign` (text, nullable) - campaign name
      - `utm_term` (text, nullable) - search term
      - `utm_content` (text, nullable) - ad content variant
      - `coupon_code` (text, nullable) - generated coupon code tied to this lead
      - `status` (text, default 'new') - lead status for admin tracking
      - `created_at` (timestamptz, default now())

  2. Security
    - Enable RLS on `leads` table
    - Allow anonymous inserts (for the lead capture form)
    - Restrict reads/updates/deletes to service role only (admin via edge functions)

  3. Notes
    - Unique constraint on email prevents duplicate entries
    - UTM columns enable full ad attribution tracking
    - Status column allows admin to track lead lifecycle (new, contacted, converted)
*/

CREATE TABLE IF NOT EXISTS leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  source text NOT NULL DEFAULT 'landing_page',
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_term text,
  utm_content text,
  coupon_code text,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow anonymous lead submission"
  ON leads
  FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Service role full access to leads"
  ON leads
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
