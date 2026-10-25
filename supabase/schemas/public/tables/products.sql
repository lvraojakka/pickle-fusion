CREATE TABLE "public"."products" (
  "id"                   uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "category_id"          uuid                     NOT NULL,
  "name"                 text                     NOT NULL,
  "slug"                 text                     NOT NULL,
  "short_description"    text,
  "description"          text,
  "ingredients"          text,
  "storage_instructions" text,
  "shelf_life"           text,
  "image_url"            text,
  "is_featured"          boolean                  NOT NULL DEFAULT false,
  "is_active"            boolean                  NOT NULL DEFAULT true,
  "created_at"           timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at"           timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "products_category_id_fkey" FOREIGN KEY (category_id) REFERENCES public.categories(id),
  CONSTRAINT "products_pkey" PRIMARY KEY (id),
  CONSTRAINT "products_slug_key" UNIQUE (slug)
);

ALTER TABLE "public"."products"
  ENABLE ROW LEVEL SECURITY;

CREATE INDEX products_category_active_idx ON public.products USING btree (category_id, is_active);

CREATE POLICY "Admins manage products" ON "public"."products"
  FOR ALL
  TO "authenticated"
  USING (( SELECT public.is_admin() AS is_admin))
  WITH CHECK (( SELECT public.is_admin() AS is_admin));

CREATE POLICY "Anyone reads active products" ON "public"."products"
  FOR SELECT
  TO "anon", "authenticated"
  USING (is_active);

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."products" TO "anon", "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."products" TO "service_role";

REVOKE ALL ON TABLE "public"."products" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."products" TO "postgres";
