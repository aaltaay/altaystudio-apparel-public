/*
  # Remove Colors from Store Products

  1. Changes
    - Drops the `available_colors` column from `store_products` table
    - This column is no longer needed as store products do not have color variants

  2. Notes
    - Store items will use default color values in the frontend
    - This simplifies the store product model
*/

ALTER TABLE store_products DROP COLUMN IF EXISTS available_colors;