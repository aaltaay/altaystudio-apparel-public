/*
  # Remove file_size Column from order_artwork Table

  1. Changes
    - Drop the `file_size` column from `order_artwork` table
    - This column was causing issues and is not necessary
    - File size information can be retrieved from storage metadata if needed

  2. Data Safety
    - This migration only removes the file_size column
    - All other data in the 14 existing rows will be preserved
    - This is a safe operation that does not affect artwork files or other metadata
*/

-- Drop the file_size column from order_artwork table
ALTER TABLE order_artwork DROP COLUMN IF EXISTS file_size;
