/*
  # Clean Print Type Names
  
  1. Changes
    - Update print_types table to remove pricing information from name field
    - Changes:
      - '+ $0 (Blank)' → 'Blank'
      - '+ $3 (Small Front)' → 'Small Front'
      - '+ $6 (Front + Back)' → 'Front + Back'
      - '+ $4 (Large Front)' → 'Large Front'
  
  2. Reason
    - Removes redundant pricing display in cart
    - Name field should only contain semantic names
    - Pricing is handled separately by surcharge field
    - UI components will format display consistently
*/

-- Update print type names to remove pricing information
UPDATE print_types 
SET name = 'Blank' 
WHERE type = 'blank';

UPDATE print_types 
SET name = 'Small Front' 
WHERE type = 'pocket';

UPDATE print_types 
SET name = 'Front + Back' 
WHERE type = 'pocket_back';

UPDATE print_types 
SET name = 'Large Front' 
WHERE type = 'full_front';
