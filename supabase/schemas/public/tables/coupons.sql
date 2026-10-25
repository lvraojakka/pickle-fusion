CREATE TABLE "public"."coupons" (
  "id"             uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "code"           text                     NOT NULL,
  "discount_type"  text                     NOT NULL,
  "discount_value" integer                  NOT NULL,
  "active"         boolean                  NOT NULL DEFAULT true,
  "expires_at"     timestamp with time zone,
  CONSTRAINT "coupons_code_key" UNIQUE (code),
  CONSTRAINT "coupons_discount_type_check" CHECK ((discount_type = ANY (ARRAY['percent'::text, 'fixed'::text]))),
  CONSTRAINT "coupons_discount_value_check" CHECK ((discount_value > 0)),
  CONSTRAINT "coupons_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."coupons"
  ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage coupons" ON "public"."coupons"
  FOR ALL
  TO "authenticated"
  USING (( SELECT public.is_admin() AS is_admin))
  WITH CHECK (( SELECT public.is_admin() AS is_admin));

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."coupons" TO "anon", "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."coupons" TO "service_role";

REVOKE ALL ON TABLE "public"."coupons" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."coupons" TO "postgres";
