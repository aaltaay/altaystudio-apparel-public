/*
  # Add product restrictions and single-use support to coupons

  1. Modified Tables
    - `coupons`
      - `applicable_products` (jsonb, nullable) - Array of product types this coupon applies to. NULL means all products.
      - `max_uses` (integer, nullable, default null) - Maximum number of times this coupon can be used. NULL means unlimited.

  2. Important Notes
    - Existing coupons are unaffected (NULL applicable_products = all products allowed)
    - Lead-generated free shirt coupons will set applicable_products to shirt types only
    - max_uses = 1 for single-use coupons
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'coupons' AND column_name = 'applicable_products'
  ) THEN
    ALTER TABLE coupons ADD COLUMN applicable_products jsonb DEFAULT NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'coupons' AND column_name = 'max_uses'
  ) THEN
    ALTER TABLE coupons ADD COLUMN max_uses integer DEFAULT NULL;
  END IF;
END $$;
