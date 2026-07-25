/*
  # Add Service Role Policies to Stripe Tables

  1. Changes
    - Add service role policies to `stripe_orders` table
    - Add service role policies to `stripe_subscriptions` table
    - Add service role policies to `orders` table for webhook updates

  2. Security
    - Allow service role to INSERT/UPDATE/DELETE on stripe_orders
    - Allow service role to INSERT/UPDATE/DELETE on stripe_subscriptions
    - Allow service role to UPDATE orders table (for webhook status updates)

  3. Important Notes
    - These policies are essential for Stripe webhook functions to work
    - Service role bypasses RLS by default, but explicit policies are best practice
    - Webhook functions use SUPABASE_SERVICE_ROLE_KEY which has service_role permissions
*/

-- Service role policies for stripe_orders
CREATE POLICY "Service role can manage stripe orders"
  ON stripe_orders
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Service role policies for stripe_subscriptions
CREATE POLICY "Service role can manage stripe subscriptions"
  ON stripe_subscriptions
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Service role policies for orders table (for webhook status updates)
CREATE POLICY "Service role can update orders"
  ON orders
  FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);