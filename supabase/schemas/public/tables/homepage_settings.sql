CREATE TABLE "public"."homepage_settings" (
  "id"                   integer NOT NULL DEFAULT 1,
  "featured_product_ids" uuid[]  NOT NULL DEFAULT '{}'::uuid[],
  CONSTRAINT "homepage_settings_id_check" CHECK ((id = 1)),
  CONSTRAINT "homepage_settings_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."homepage_settings"
  ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage homepage settings" ON "public"."homepage_settings"
  FOR ALL
  TO "authenticated"
  USING (( SELECT public.is_admin() AS is_admin))
  WITH CHECK (( SELECT public.is_admin() AS is_admin));

CREATE POLICY "Anyone reads homepage settings" ON "public"."homepage_settings"
  FOR SELECT
  TO "anon", "authenticated"
  USING (true);

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."homepage_settings" TO "anon", "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."homepage_settings" TO "service_role";

REVOKE ALL ON TABLE "public"."homepage_settings" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."homepage_settings" TO "postgres";
