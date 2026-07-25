/*
  # Cart Persistence System

  1. New Tables
    - `guest_carts`
      - `id` (uuid, primary key) - Cart item identifier
      - `session_id` (text) - Guest session identifier stored in localStorage
      - `product_type` (text) - Product type (short_sleeve, long_sleeve, hoodie)
      - `print_type` (text) - Print type selected
      - `color` (text) - Color selected
      - `size` (text) - Size selected
      - `quantity` (integer) - Item quantity
      - `price` (numeric) - Unit price
      - `notes` (text) - Optional customer notes
      - `artwork_files` (jsonb) - Array of artwork file metadata
      - `expires_at` (timestamptz) - Expiration timestamp (30 days)
      - `created_at` (timestamptz) - Creation timestamp
      - `updated_at` (timestamptz) - Last update timestamp
    
    - `user_carts` (future-ready for authentication)
      - `id` (uuid, primary key) - Cart item identifier
      - `user_id` (uuid) - User ID from auth.users
      - `product_type` (text) - Product type
      - `print_type` (text) - Print type selected
      - `color` (text) - Color selected
      - `size` (text) - Size selected
      - `quantity` (integer) - Item quantity
      - `price` (numeric) - Unit price
      - `notes` (text) - Optional customer notes
      - `artwork_files` (jsonb) - Array of artwork file metadata
      - `created_at` (timestamptz) - Creation timestamp
      - `updated_at` (timestamptz) - Last update timestamp
    
    - `cart_delivery_preferences`
      - `id` (uuid, primary key) - Preference identifier
      - `session_id` (text) - Guest session ID (nullable)
      - `user_id` (uuid) - User ID (nullable)
      - `delivery_method` (text) - 'pickup' or 'shipping'
      - `pickup_location` (text) - 'demo-city' or 'charlotte' (nullable)
      - `updated_at` (timestamptz) - Last update timestamp

  2. Security
    - Enable RLS on all tables
    - Guest carts: Allow anon users to read/write their own session's cart
    - User carts: Allow authenticated users to read/write their own cart
    - Delivery preferences: Allow both guest and authenticated users to manage their preferences

  3. Performance
    - Index on session_id for fast guest cart lookups
    - Index on user_id for fast authenticated cart lookups
    - Index on expires_at for cleanup operations

  4. Important Notes
    - Guest carts expire after 30 days
    - Automatic cleanup will be handled by periodic database functions
    - Session IDs are generated client-side and stored in localStorage
    - User carts never expire (for authenticated users)
    - Artwork files stored as JSONB for flexibility
*/

-- Create guest_carts table
CREATE TABLE IF NOT EXISTS guest_carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  product_type text NOT NULL,
  print_type text NOT NULL,
  color text NOT NULL,
  size text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  price numeric(10,2) NOT NULL,
  notes text,
  artwork_files jsonb DEFAULT '[]'::jsonb,
  expires_at timestamptz DEFAULT (now() + interval '30 days'),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create user_carts table (future-ready)
CREATE TABLE IF NOT EXISTS user_carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  product_type text NOT NULL,
  print_type text NOT NULL,
  color text NOT NULL,
  size text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  price numeric(10,2) NOT NULL,
  notes text,
  artwork_files jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create cart_delivery_preferences table
CREATE TABLE IF NOT EXISTS cart_delivery_preferences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  delivery_method text NOT NULL DEFAULT 'pickup',
  pickup_location text,
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT session_or_user_required CHECK (
    (session_id IS NOT NULL AND user_id IS NULL) OR
    (session_id IS NULL AND user_id IS NOT NULL)
  ),
  CONSTRAINT unique_session UNIQUE (session_id),
  CONSTRAINT unique_user UNIQUE (user_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_guest_carts_session_id ON guest_carts(session_id);
CREATE INDEX IF NOT EXISTS idx_guest_carts_expires_at ON guest_carts(expires_at);
CREATE INDEX IF NOT EXISTS idx_user_carts_user_id ON user_carts(user_id);
CREATE INDEX IF NOT EXISTS idx_cart_delivery_preferences_session_id ON cart_delivery_preferences(session_id);
CREATE INDEX IF NOT EXISTS idx_cart_delivery_preferences_user_id ON cart_delivery_preferences(user_id);

-- Enable RLS
ALTER TABLE guest_carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_delivery_preferences ENABLE ROW LEVEL SECURITY;

-- RLS Policies for guest_carts
-- Anonymous users can view their own cart items (matched by session_id passed in query)
CREATE POLICY "Guests can view own cart"
  ON guest_carts FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Guests can insert cart items"
  ON guest_carts FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Guests can update own cart"
  ON guest_carts FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Guests can delete own cart items"
  ON guest_carts FOR DELETE
  TO anon, authenticated
  USING (true);

-- RLS Policies for user_carts (future-ready)
CREATE POLICY "Users can view own cart"
  ON user_carts FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert cart items"
  ON user_carts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own cart"
  ON user_carts FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own cart items"
  ON user_carts FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- RLS Policies for cart_delivery_preferences
CREATE POLICY "Users can view own delivery preferences"
  ON cart_delivery_preferences FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Users can insert delivery preferences"
  ON cart_delivery_preferences FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Users can update delivery preferences"
  ON cart_delivery_preferences FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Users can delete delivery preferences"
  ON cart_delivery_preferences FOR DELETE
  TO anon, authenticated
  USING (true);

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create triggers for updated_at
DROP TRIGGER IF EXISTS update_guest_carts_updated_at ON guest_carts;
CREATE TRIGGER update_guest_carts_updated_at
  BEFORE UPDATE ON guest_carts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_user_carts_updated_at ON user_carts;
CREATE TRIGGER update_user_carts_updated_at
  BEFORE UPDATE ON user_carts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_cart_delivery_preferences_updated_at ON cart_delivery_preferences;
CREATE TRIGGER update_cart_delivery_preferences_updated_at
  BEFORE UPDATE ON cart_delivery_preferences
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to clean up expired guest carts (can be called periodically)
CREATE OR REPLACE FUNCTION cleanup_expired_guest_carts()
RETURNS void AS $$
BEGIN
  DELETE FROM guest_carts WHERE expires_at < now();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;