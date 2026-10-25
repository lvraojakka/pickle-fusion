CREATE POLICY "Admins delete product images" ON "storage"."objects"
  FOR DELETE
  TO "authenticated"
  USING (((bucket_id = 'product-images'::text) AND ( SELECT public.is_admin() AS is_admin)));

CREATE POLICY "Admins update product images" ON "storage"."objects"
  FOR UPDATE
  TO "authenticated"
  USING (((bucket_id = 'product-images'::text) AND ( SELECT public.is_admin() AS is_admin)))
  WITH CHECK (((bucket_id = 'product-images'::text) AND ( SELECT public.is_admin() AS is_admin)));

CREATE POLICY "Admins upload product images" ON "storage"."objects"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (((bucket_id = 'product-images'::text) AND ( SELECT public.is_admin() AS is_admin)));

CREATE POLICY "Public reads product image objects" ON "storage"."objects"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((bucket_id = 'product-images'::text));
