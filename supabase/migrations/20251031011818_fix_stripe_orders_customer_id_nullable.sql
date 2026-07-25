/*
  # Fix stripe_orders customer_id to be nullable

  1. Changes
    - Alter `customer_id` column in `stripe_orders` table to allow NULL values
    - This allows orders without a customer record (guest checkouts)

  2. Reasoning
    - Not all Stripe checkout sessions have a customer_id
    - Guest checkouts don't create customer records
    - Email is still captured in customer_details
*/

-- Make customer_id nullable in stripe_orders table
ALTER TABLE stripe_orders ALTER COLUMN customer_id DROP NOT NULL;
