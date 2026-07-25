/*
  # Add Promo Coupon Support for Email-Based Discounts

  1. Schema Changes
    - Add `email` column (text, nullable) - Email address associated with promo coupon
    - Add `discount_percent` column (integer, nullable) - Percentage discount (e.g., 40 for 40% off)
    - Add `expires_at` column (timestamptz, nullable) - Expiration date for promo coupons
    - Add `is_promo` column (boolean) - Distinguishes promo coupons from regular coupons
    - Add `promo_source` column (text, nullable) - Tracks where promo came from (e.g., 'popup', 'exit_intent')

  2. Indexes
    - Index on email for fast lookups when checking if user has existing coupon
    - Index on expires_at for finding expired coupons

  3. Notes
    - Existing coupons (like ALTAYSTUDIO) remain unchanged with discount_type='free'
    - New promo coupons use discount_percent for percentage-based discounts
    - Promo coupons are tied to email addresses for tracking
*/

-- Add new columns for promo coupon support
ALTER TABLE coupons ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE coupons ADD COLUMN IF NOT EXISTS discount_percent integer;
ALTER TABLE coupons ADD COLUMN IF NOT EXISTS expires_at timestamptz;
ALTER TABLE coupons ADD COLUMN IF NOT EXISTS is_promo boolean NOT NULL DEFAULT false;
ALTER TABLE coupons ADD COLUMN IF NOT EXISTS promo_source text;

-- Create index for email lookups (finding existing promo for user)
CREATE INDEX IF NOT EXISTS idx_coupons_email ON coupons(email) WHERE email IS NOT NULL;

-- Create index for expiration checks
CREATE INDEX IF NOT EXISTS idx_coupons_expires_at ON coupons(expires_at) WHERE expires_at IS NOT NULL;

-- Create index for promo coupons
CREATE INDEX IF NOT EXISTS idx_coupons_is_promo ON coupons(is_promo) WHERE is_promo = true;
