/*
  # Add Phone Column to Leads Table

  1. Changes
    - Add `phone` column (nullable text) to `leads` table
    - Make `email` column nullable (was required, now optional)
    - Add check constraint to ensure at least one contact method exists (phone OR email)
  
  2. Purpose
    - Support campaign leads that may only have a phone number
    - Allow flexibility for leads with email-only, phone-only, or both
    - Used for City of Oaks Classic campaign and future campaigns
*/

-- Add phone column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' 
    AND table_name = 'leads' 
    AND column_name = 'phone'
  ) THEN
    ALTER TABLE leads ADD COLUMN phone text;
  END IF;
END $$;

-- Make email column nullable (it was previously required)
ALTER TABLE leads ALTER COLUMN email DROP NOT NULL;

-- Add check constraint to ensure at least one contact method exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE constraint_name = 'leads_contact_method_required'
    AND table_name = 'leads'
  ) THEN
    ALTER TABLE leads ADD CONSTRAINT leads_contact_method_required
      CHECK (email IS NOT NULL OR phone IS NOT NULL);
  END IF;
END $$;

-- Add index on phone for faster lookups
CREATE INDEX IF NOT EXISTS idx_leads_phone ON leads(phone) WHERE phone IS NOT NULL;
