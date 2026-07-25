/*
  # Update Campaign Settings for Multiple Campaigns

  1. Schema Changes
    - Drop unique constraint on `campaign_type` to allow multiple campaigns of the same type
    - Add `display_order` column to control which campaign shows first (lower = higher priority)
    - Campaigns are now ordered by display_order, with lowest order shown first

  2. Notes
    - Existing campaigns will get display_order = 0
    - Frontend will show the first eligible campaign based on display_order
    - Each campaign has independent dismiss tracking using campaign ID
    - dismissCooldownHours in settings replaces dismissCooldownDays (0 = show every page load)
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'campaign_settings' AND column_name = 'display_order'
  ) THEN
    ALTER TABLE campaign_settings ADD COLUMN display_order integer DEFAULT 0 NOT NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_campaign_settings_display_order ON campaign_settings(display_order);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'campaign_settings_campaign_type_key'
  ) THEN
    ALTER TABLE campaign_settings DROP CONSTRAINT campaign_settings_campaign_type_key;
  END IF;
END $$;
