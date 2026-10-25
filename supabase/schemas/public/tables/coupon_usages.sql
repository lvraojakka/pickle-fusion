CREATE TABLE "public"."coupon_usages" (
  "id"          uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "coupon_id"   uuid                     NOT NULL,
  "order_id"    uuid                     NOT NULL,
  "customer_id" uuid,
  "created_at"  timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "coupon_usages_pkey" PRIMARY KEY (id),
  CONSTRAINT "coupon_usages_coupon_id_fkey" FOREIGN KEY (coupon_id) REFERENCES public.coupons(id),
  CONSTRAINT "coupon_usages_customer_id_fkey" FOREIGN KEY (customer_id) REFERENCES public.customers(id),
  CONSTRAINT "coupon_usages_order_id_fkey" FOREIGN KEY (order_id) REFERENCES public.orders(id)
);

ALTER TABLE "public"."coupon_usages"
  ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage coupon usages" ON "public"."coupon_usages"
  FOR ALL
  TO "authenticated"
  USING (( SELECT public.is_admin() AS is_admin))
  WITH CHECK (( SELECT public.is_admin() AS is_admin));

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."coupon_usages" TO "anon", "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."coupon_usages" TO "service_role";

REVOKE ALL ON TABLE "public"."coupon_usages" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."coupon_usages" TO "postgres";
