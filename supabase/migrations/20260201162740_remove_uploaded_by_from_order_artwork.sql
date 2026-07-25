/*
  # Remove uploaded_by Column from Order Artwork

  1. Changes
    - Drop `uploaded_by` column from `order_artwork` table
    - This field is redundant since file_type already indicates the source
    - customer_upload = uploaded by customer
    - mockup = uploaded by admin

  2. Notes
    - This column has been removed from all edge functions
    - Frontend code has been updated to not send this field
*/

-- Drop uploaded_by column if it exists
ALTER TABLE order_artwork DROP COLUMN IF EXISTS uploaded_by;
