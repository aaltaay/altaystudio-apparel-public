-- Remove print types and product print images tables
DROP TABLE IF EXISTS schema_apparel.product_print_images CASCADE;
DROP TABLE IF EXISTS schema_apparel.print_types CASCADE;

-- Drop trigger function validating print placements if exists
DROP FUNCTION IF EXISTS schema_apparel.validate_print_type_placements() CASCADE;
