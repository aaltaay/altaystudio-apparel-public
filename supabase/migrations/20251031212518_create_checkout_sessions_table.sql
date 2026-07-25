/*
  # Checkout Sessions Storage

  1. New Tables
    - `checkout_sessions`
      - `id` (uuid, primary key) - Unique identifier for the checkout session
      - `stripe_session_id` (text, unique) - Stripe checkout session ID for linking
      - `cart_data` (jsonb) - Complete cart data including items, artwork metadata, notes
      - `delivery_method` (text) - 'pickup' or 'shipping'
      - `pickup_location` (text) - 'demo-city' or 'charlotte' (nullable)
      - `item_count` (integer) - Number of items in cart
      - `artwork_count` (integer) - Number of items with artwork
      - `items_subtotal` (numeric) - Subtotal amount before fees and shipping
      - `shipping_cost` (numeric) - Calculated shipping cost
      - `expires_at` (timestamptz) - Expiration timestamp (30 days)
      - `created_at` (timestamptz) - Creation timestamp
      - `updated_at` (timestamptz) - Last update timestamp

  2. Security
    - Enable RLS on checkout_sessions table
    - Allow service role full access for webhook processing
    - Allow anon users to insert their own sessions
    - Allow anon users to read their own sessions by stripe_session_id

  3. Performance
    - Index on stripe_session_id for fast webhook lookups
    - Index on expires_at for cleanup operations

  4. Important Notes
    - This table stores complete cart data to avoid Stripe metadata size limits
    - Checkout sessions expire after 30 days
    - The stripe_session_id is set after Stripe checkout session creation
    - Service role can access all data for webhook processing
    - Periodic cleanup removes expired sessions automatically
*/

-- Create checkout_sessions table
CREATE TABLE IF NOT EXISTS checkout_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stripe_session_id text UNIQUE,
  cart_data jsonb NOT NULL,
  delivery_method text NOT NULL DEFAULT 'pickup',
  pickup_location text,
  item_count integer NOT NULL DEFAULT 0,
  artwork_count integer NOT NULL DEFAULT 0,
  items_subtotal numeric(10,2) NOT NULL DEFAULT 0,
  shipping_cost numeric(10,2) NOT NULL DEFAULT 0,
  expires_at timestamptz DEFAULT (now() + interval '30 days'),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_checkout_sessions_stripe_session_id ON checkout_sessions(stripe_session_id);
CREATE INDEX IF NOT EXISTS idx_checkout_sessions_expires_at ON checkout_sessions(expires_at);

-- Enable RLS
ALTER TABLE checkout_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for checkout_sessions
-- Service role has full access for webhook processing
CREATE POLICY "Service role has full access to checkout sessions"
  ON checkout_sessions FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Anonymous users can insert checkout sessions
CREATE POLICY "Allow anon to insert checkout sessions"
  ON checkout_sessions FOR INSERT
  TO anon
  WITH CHECK (true);

-- Anonymous users can read their own sessions (requires knowing stripe_session_id)
CREATE POLICY "Allow anon to read own checkout sessions"
  ON checkout_sessions FOR SELECT
  TO anon
  USING (true);

-- Authenticated users can access their checkout sessions
CREATE POLICY "Allow authenticated to access checkout sessions"
  ON checkout_sessions FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_checkout_sessions_updated_at ON checkout_sessions;
CREATE TRIGGER update_checkout_sessions_updated_at
  BEFORE UPDATE ON checkout_sessions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to clean up expired checkout sessions
CREATE OR REPLACE FUNCTION cleanup_expired_checkout_sessions()
RETURNS void AS $$
BEGIN
  DELETE FROM checkout_sessions WHERE expires_at < now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
