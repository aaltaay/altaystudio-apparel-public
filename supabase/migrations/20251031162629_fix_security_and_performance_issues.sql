/*
  # Fix Security and Performance Issues
  
  1. Add Missing Indexes
    - Add index on order_items.order_id foreign key
    - Add index on product_print_images.print_type_id foreign key
  
  2. Optimize RLS Policies
    - Update stripe_customers RLS policy to use (SELECT auth.uid())
    - Update stripe_subscriptions RLS policy to use (SELECT auth.uid())
    - Update stripe_orders RLS policy to use (SELECT auth.uid())
    - Update webhook_events RLS policy to use (SELECT auth.uid())
  
  3. Fix Function Search Path Mutability
    - Set search_path for validate_print_type_placements function
    - Set search_path for update_product_print_images_updated_at function
  
  4. Remove Unused Indexes
    - Drop idx_webhook_events_session_id
    - Drop idx_webhook_events_customer_email
    - Drop idx_webhook_events_event_type
*/

-- 1. Add Missing Indexes for Foreign Keys
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_product_print_images_print_type_id ON product_print_images(print_type_id);

-- 2. Optimize RLS Policies - Drop and recreate with optimized auth function calls

-- stripe_customers policies
DROP POLICY IF EXISTS "Users can view their own customer data" ON stripe_customers;
CREATE POLICY "Users can view their own customer data"
  ON stripe_customers
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()) AND deleted_at IS NULL);

-- stripe_subscriptions policies
DROP POLICY IF EXISTS "Users can view their own subscription data" ON stripe_subscriptions;
CREATE POLICY "Users can view their own subscription data"
  ON stripe_subscriptions
  FOR SELECT
  TO authenticated
  USING (
    customer_id IN (
      SELECT customer_id FROM stripe_customers
      WHERE user_id = (SELECT auth.uid()) AND deleted_at IS NULL
    ) 
    AND deleted_at IS NULL
  );

-- stripe_orders policies
DROP POLICY IF EXISTS "Users can view their own order data" ON stripe_orders;
CREATE POLICY "Users can view their own order data"
  ON stripe_orders
  FOR SELECT
  TO authenticated
  USING (
    customer_id IN (
      SELECT customer_id FROM stripe_customers
      WHERE user_id = (SELECT auth.uid()) AND deleted_at IS NULL
    )
    AND deleted_at IS NULL
  );

-- webhook_events policies
DROP POLICY IF EXISTS "Users can view own webhook events" ON webhook_events;
CREATE POLICY "Users can view own webhook events"
  ON webhook_events
  FOR SELECT
  TO authenticated
  USING (
    customer_email = (
      SELECT email FROM auth.users WHERE id = (SELECT auth.uid())
    )::text
  );

-- 3. Fix Function Search Path Mutability
CREATE OR REPLACE FUNCTION validate_print_type_placements()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.placements IS NULL THEN
    NEW.placements := '[]'::jsonb;
  END IF;
  
  IF jsonb_typeof(NEW.placements) != 'array' THEN
    NEW.placements := '[]'::jsonb;
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION update_product_print_images_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 4. Remove Unused Indexes
DROP INDEX IF EXISTS idx_webhook_events_session_id;
DROP INDEX IF EXISTS idx_webhook_events_customer_email;
DROP INDEX IF EXISTS idx_webhook_events_event_type;
