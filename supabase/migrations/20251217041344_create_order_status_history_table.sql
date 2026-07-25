/*
  # Create Order Status History Table

  1. New Tables
    - `order_status_history`
      - `id` (uuid, primary key)
      - `order_id` (uuid, foreign key to admin_orders)
      - `previous_status` (text, nullable for first entry)
      - `new_status` (text)
      - `changed_by` (text: admin / customer / system)
      - `notes` (text)
      - `changed_at` (timestamptz)

  2. Security
    - Enable RLS on order_status_history table
    - Add policy for service role access only

  3. Indexes
    - Index on order_id for lookups
    - Index on changed_at for chronological queries
*/

-- Create order_status_history table
CREATE TABLE IF NOT EXISTS order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES admin_orders(id) ON DELETE CASCADE,
  previous_status text,
  new_status text NOT NULL,
  changed_by text NOT NULL DEFAULT 'system' CHECK (changed_by IN ('admin', 'customer', 'system')),
  notes text DEFAULT '',
  changed_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE order_status_history ENABLE ROW LEVEL SECURITY;

-- Create policy for service role only
CREATE POLICY "Service role can manage order_status_history"
  ON order_status_history
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_order_status_history_order_id ON order_status_history(order_id);
CREATE INDEX IF NOT EXISTS idx_order_status_history_changed_at ON order_status_history(changed_at DESC);

-- Create trigger to automatically log status changes
CREATE OR REPLACE FUNCTION log_order_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.order_status IS DISTINCT FROM NEW.order_status THEN
    INSERT INTO order_status_history (order_id, previous_status, new_status, changed_by, notes)
    VALUES (NEW.id, OLD.order_status::text, NEW.order_status::text, 'system', '');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS admin_orders_status_change ON admin_orders;
CREATE TRIGGER admin_orders_status_change
  AFTER UPDATE ON admin_orders
  FOR EACH ROW
  EXECUTE FUNCTION log_order_status_change();