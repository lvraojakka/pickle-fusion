CREATE TABLE "public"."customers" (
  "id"           uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "full_name"    text                     NOT NULL,
  "phone"        text,
  "email"        text,
  "created_at"   timestamp with time zone NOT NULL DEFAULT now(),
  "auth_user_id" uuid,
  CONSTRAINT "customers_auth_user_id_fkey" FOREIGN KEY (auth_user_id) REFERENCES auth.users(id) ON DELETE SET NULL,
  CONSTRAINT "customers_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."customers"
  ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX customers_auth_user_id_unique ON public.customers USING btree (auth_user_id)
  WHERE (auth_user_id IS NOT NULL);

CREATE POLICY "Admins manage customers" ON "public"."customers"
  FOR ALL
  TO "authenticated"
  USING (( SELECT public.is_admin() AS is_admin))
  WITH CHECK (( SELECT public.is_admin() AS is_admin));

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."customers" TO "anon", "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."customers" TO "service_role";

REVOKE ALL ON TABLE "public"."customers" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."customers" TO "postgres";
