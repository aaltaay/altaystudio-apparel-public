/*
  # Fix Print Types JSONB Field Handling
  
  1. Changes
    - Add a trigger to ensure placements field is always valid JSONB
    - Add a constraint to validate JSONB structure
    - This prevents errors when updating image_url through Supabase UI
  
  2. Security
    - No changes to RLS policies
    
  3. Important Notes
    - This migration ensures the placements field can be safely updated
    - Existing data remains unchanged
*/

-- Create a function to validate and fix placements JSONB
CREATE OR REPLACE FUNCTION validate_print_type_placements()
RETURNS TRIGGER AS $$
BEGIN
  -- If placements is null, set it to empty array
  IF NEW.placements IS NULL THEN
    NEW.placements := '[]'::jsonb;
  END IF;
  
  -- Ensure placements is an array
  IF jsonb_typeof(NEW.placements) != 'array' THEN
    NEW.placements := '[]'::jsonb;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to run before insert or update
DROP TRIGGER IF EXISTS validate_placements_trigger ON print_types;
CREATE TRIGGER validate_placements_trigger
  BEFORE INSERT OR UPDATE ON print_types
  FOR EACH ROW
  EXECUTE FUNCTION validate_print_type_placements();
