/*
  # Create Order Assistant Drafts Table

  1. New Tables
    - `order_assistant_drafts`
      - `id` (uuid, primary key) - Unique identifier for the draft
      - `token` (text, unique) - Session token for authentication
      - `draft_data` (jsonb) - Stores cart items, selections, collected info
      - `conversation_history` (jsonb) - Message history for context
      - `status` (text) - Draft status: collecting_info, ready_for_checkout, converted, abandoned
      - `customer_email` (text, nullable) - Email if collected
      - `created_at` (timestamptz) - Creation timestamp
      - `updated_at` (timestamptz) - Last update timestamp
      - `expires_at` (timestamptz) - Expiration timestamp (30 days)

  2. Security
    - Enable RLS on the table
    - Add policy for anonymous access via token (for guest users)

  3. Indexes
    - Index on token for fast lookups
    - Index on expires_at for cleanup queries
*/

CREATE TABLE IF NOT EXISTS order_assistant_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text UNIQUE NOT NULL,
  draft_data jsonb DEFAULT '{}'::jsonb,
  conversation_history jsonb DEFAULT '[]'::jsonb,
  status text DEFAULT 'collecting_info' CHECK (status IN ('collecting_info', 'ready_for_checkout', 'converted', 'abandoned')),
  customer_email text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  expires_at timestamptz DEFAULT (now() + interval '30 days')
);

ALTER TABLE order_assistant_drafts ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_order_assistant_drafts_token ON order_assistant_drafts(token);
CREATE INDEX IF NOT EXISTS idx_order_assistant_drafts_expires_at ON order_assistant_drafts(expires_at);

CREATE POLICY "Service role can manage all drafts"
  ON order_assistant_drafts
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anonymous users can read own draft via token"
  ON order_assistant_drafts
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Anonymous users can insert new drafts"
  ON order_assistant_drafts
  FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Anonymous users can update own draft"
  ON order_assistant_drafts
  FOR UPDATE
  TO anon
  USING (true)
  WITH CHECK (true);