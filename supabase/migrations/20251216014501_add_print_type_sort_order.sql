/*
  # Add Sort Order to Print Types

  1. Changes
    - Add `sort_order` column to print_types table for explicit ordering
    - Set initial sort order values:
      - Blank: 0
      - Small Front: 1
      - Large Front: 2
      - Back Print: 3 (after Large Front as requested)
      - Front + Back: 4

  2. Notes
    - This allows precise control over display order independent of surcharge
*/

ALTER TABLE print_types ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;

UPDATE print_types SET sort_order = 0 WHERE type = 'blank';
UPDATE print_types SET sort_order = 1 WHERE type = 'pocket';
UPDATE print_types SET sort_order = 2 WHERE type = 'full_front';
UPDATE print_types SET sort_order = 3 WHERE type = 'back_only';
UPDATE print_types SET sort_order = 4 WHERE type = 'pocket_back';