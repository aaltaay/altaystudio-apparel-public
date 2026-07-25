/*
  # Add name column to leads table

  1. Changes
    - Add `name` column to `leads` table for storing contact names from campaign forms

  2. Notes
    - Column is nullable to maintain backwards compatibility with existing leads
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'leads' AND column_name = 'name'
  ) THEN
    ALTER TABLE leads ADD COLUMN name text;
  END IF;
END $$;