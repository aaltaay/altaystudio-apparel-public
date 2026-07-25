/*
  # Add plain text description column to store_products

  1. Changes
    - Add `description_text` column for plain text version of description
    - This allows rich HTML in `description` while having searchable plain text in `description_text`
    - Used for card previews and search functionality

  2. Notes
    - Existing products will have NULL description_text initially
    - Admin panel will populate both fields when descriptions are saved
*/

ALTER TABLE store_products
ADD COLUMN IF NOT EXISTS description_text text;