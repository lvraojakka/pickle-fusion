CREATE TABLE "public"."product_variants" (
  "id"             uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "product_id"     uuid                     NOT NULL,
  "weight"         text                     NOT NULL,
  "price"          integer                  NOT NULL,
  "mrp"            integer,
  "sku"            text,
  "stock_quantity" integer,
  "is_active"      boolean                  NOT NULL DEFAULT true,
  "created_at"     timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"     timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "product_variants_check" CHECK (((mrp IS NULL) OR (mrp >= price))),
  CONSTRAINT "product_variants_pkey" PRIMARY KEY (id),
  CONSTRAINT "product_variants_price_check" CHECK ((price > 0)),
  CONSTRAINT "product_variants_product_id_weight_key" UNIQUE (product_id, weight),
  CONSTRAINT "product_variants_sku_key" UNIQUE (sku),
  CONSTRAINT "product_variants_stock_quantity_check" CHECK (((stock_quantity IS NULL) OR (stock_quantity >= 0))),
  CONSTRAINT "product_variants_weight_check" CHECK ((weight = ANY (ARRAY['250g'::text, '500g'::text, '1kg'::text]))),
  CONSTRAINT "product_variants_product_id_fkey" FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE
);

ALTER TABLE "public"."product_variants"
  ENABLE ROW LEVEL SECURITY;

CREATE INDEX variants_product_idx ON public.product_variants USING btree (product_id);

CREATE POLICY "Admins manage variants" ON "public"."product_variants"
  FOR ALL
  TO "authenticated"
  USING (( SELECT public.is_admin() AS is_admin))
  WITH CHECK (( SELECT public.is_admin() AS is_admin));

CREATE POLICY "Anyone reads variants of active products" ON "public"."product_variants"
  FOR SELECT
  TO "anon", "authenticated"
  USING ((is_active AND (EXISTS ( SELECT 1
   FROM public.products p
  WHERE ((p.id = product_variants.product_id) AND p.is_active)))));

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."product_variants" TO "anon", "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."product_variants" TO "service_role";

REVOKE ALL ON TABLE "public"."product_variants" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."product_variants" TO "postgres";
