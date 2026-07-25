/*
  # Create Campaign Settings Table

  1. New Tables
    - `campaign_settings`
      - `id` (uuid, primary key)
      - `campaign_type` (text, unique) - Type identifier like 'email_popup'
      - `name` (text) - Display name for the campaign
      - `is_enabled` (boolean) - Whether the campaign is active
      - `settings` (jsonb) - Flexible storage for campaign configuration including:
        - Discount settings (percentage, expiration days)
        - Timing settings (delay before popup appears)
        - Content settings (headline, subheadline, button text, etc.)
        - Appearance settings (colors, fonts, gradients)
      - `created_at` (timestamptz) - Creation timestamp
      - `updated_at` (timestamptz) - Last update timestamp

  2. Security
    - Enable RLS on `campaign_settings` table
    - Add policy for service role access (admin operations via edge functions)

  3. Initial Data
    - Insert default email_popup campaign settings
*/

CREATE TABLE IF NOT EXISTS campaign_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_type text UNIQUE NOT NULL,
  name text NOT NULL,
  is_enabled boolean DEFAULT true NOT NULL,
  settings jsonb DEFAULT '{}'::jsonb NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

ALTER TABLE campaign_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage campaign settings"
  ON campaign_settings
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Public can read enabled campaigns"
  ON campaign_settings
  FOR SELECT
  TO anon, authenticated
  USING (is_enabled = true);

CREATE INDEX IF NOT EXISTS idx_campaign_settings_type ON campaign_settings(campaign_type);
CREATE INDEX IF NOT EXISTS idx_campaign_settings_enabled ON campaign_settings(is_enabled);

INSERT INTO campaign_settings (campaign_type, name, is_enabled, settings)
VALUES (
  'email_popup',
  'Email Signup Popup',
  true,
  '{
    "discount": {
      "percentage": 20,
      "expirationDays": 7
    },
    "timing": {
      "delaySeconds": 5,
      "showOnExitIntent": true,
      "dismissCooldownDays": 7
    },
    "content": {
      "headline": "Exclusive Offer",
      "subheadline": "Your first order - Limited time only",
      "inputPlaceholder": "your@email.com",
      "buttonText": "Claim My {discount}% Off",
      "successMessage": "Your {discount}% discount has been applied to checkout!",
      "disclaimer": "By subscribing, you agree to receive marketing emails. Unsubscribe anytime."
    },
    "appearance": {
      "primaryColor": "#10b981",
      "secondaryColor": "#14b8a6",
      "gradientDirection": "to bottom right",
      "fontFamily": "inherit",
      "headlineSize": "2xl",
      "discountSize": "5xl",
      "borderRadius": "2xl",
      "showSparkles": true,
      "showGiftIcon": true
    }
  }'::jsonb
)
ON CONFLICT (campaign_type) DO NOTHING;