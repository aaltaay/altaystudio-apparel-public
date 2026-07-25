/*
  # Remove 3 products: Women's V-Neck, Hat, Tote Bag

  These products are being discontinued and removed from the storefront.
  Deletes rows from the products table by type.

  Note: If there are foreign key references (e.g. order line items),
  this will fail. In that case, consider soft-deleting instead.
*/

DELETE FROM schema_apparel.products
WHERE type IN ('womens_vneck', 'hat', 'tote_bag', 'v_neck');
