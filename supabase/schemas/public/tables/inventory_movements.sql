CREATE TABLE "public"."inventory_movements" (
  "id"             uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "variant_id"     uuid                     NOT NULL,
  "quantity_delta" integer                  NOT NULL,
  "note"           text,
  "created_at"     timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "inventory_movements_pkey" PRIMARY KEY (id),
  CONSTRAINT "inventory_movements_variant_id_fkey" FOREIGN KEY (variant_id) REFERENCES public.product_variants(id)
);

ALTER TABLE "public"."inventory_movements"
  ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage inventory movements" ON "public"."inventory_movements"
  FOR ALL
  TO "authenticated"
  USING (( SELECT public.is_admin() AS is_admin))
  WITH CHECK (( SELECT public.is_admin() AS is_admin));

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."inventory_movements" TO "anon", "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."inventory_movements" TO "service_role";

REVOKE ALL ON TABLE "public"."inventory_movements" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."inventory_movements" TO "postgres";
