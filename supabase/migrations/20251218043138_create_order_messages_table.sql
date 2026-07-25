/*
  # Create Order Messages Table for Customer-Admin Communication

  1. New Types
    - `message_sender_type` enum:
      - customer: Message sent by the customer
      - admin: Message sent by Altay Studio admin

  2. New Tables
    - `order_messages`
      - `id` (uuid, primary key)
      - `order_id` (uuid, references admin_orders)
      - `sender_type` (message_sender_type enum)
      - `sender_name` (text - customer name or "Altay Studio")
      - `message` (text - the message content)
      - `attachments` (jsonb array - stores file metadata)
      - `is_read` (boolean, default false)
      - `created_at` (timestamp)

  3. Security
    - Enable RLS on order_messages table
    - Service role has full access for admin operations
    - No public access - all access through edge functions

  4. Indexes
    - Index on order_id for fast message lookups
    - Index on created_at for chronological ordering
    - Index on is_read for filtering unread messages

  5. Notes
    - Attachments JSONB structure: [{name, storage_path, mime_type, size}]
    - Messages can be sent at any order stage
    - Email notifications triggered via edge functions
*/

-- Create message sender type enum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'message_sender_type') THEN
    CREATE TYPE message_sender_type AS ENUM ('customer', 'admin');
  END IF;
END $$;

-- Create order_messages table
CREATE TABLE IF NOT EXISTS order_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES admin_orders(id) ON DELETE CASCADE,
  sender_type message_sender_type NOT NULL,
  sender_name text NOT NULL,
  message text NOT NULL,
  attachments jsonb DEFAULT '[]',
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE order_messages ENABLE ROW LEVEL SECURITY;

-- Create policy for service role only
CREATE POLICY "Service role can manage order_messages"
  ON order_messages
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_order_messages_order_id ON order_messages(order_id);
CREATE INDEX IF NOT EXISTS idx_order_messages_created_at ON order_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_messages_unread ON order_messages(order_id, is_read) WHERE is_read = false;
CREATE INDEX IF NOT EXISTS idx_order_messages_sender ON order_messages(order_id, sender_type);

-- Add comment for documentation
COMMENT ON TABLE order_messages IS 'Stores messages between customers and admins for order communication';
COMMENT ON COLUMN order_messages.attachments IS 'JSONB array of attachment objects: [{name, storage_path, mime_type, size}]';