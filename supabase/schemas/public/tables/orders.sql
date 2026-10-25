CREATE TABLE "public"."orders" (
  "id"           uuid NOT NULL DEFAULT gen_random_uuid(),
  "order_number" text NOT NULL,
  "customer_id"  uuid,
  "address_id"   uuid,
  CONSTRAINT "orders_address_id_fkey" FOREIGN KEY (address_id) REFERENCES public.addresses(id),
  CONSTRAINT "orders_customer_id_fkey" FOREIGN KEY (customer_id) REFERENCES public.customers(id),
  CONSTRAINT "orders_order_number_key" UNIQUE (order_number),
  CONSTRAINT "orders_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."orders"
  ENABLE ROW LEVEL SECURITY;

ALTER TABLE "public"."orders"
  ADD COLUMN "status" public.order_status NOT NULL DEFAULT 'PENDING'::public.order_status;

ALTER TABLE "public"."orders"
  ADD COLUMN "payment_status" public.payment_status NOT NULL DEFAULT 'PENDING'::public.payment_status;

ALTER TABLE "public"."orders"
  ADD COLUMN "shipping_status" public.shipping_status NOT NULL DEFAULT 'PENDING'::public.shipping_status;

ALTER TABLE "public"."orders"
  ADD COLUMN "subtotal" integer NOT NULL;

ALTER TABLE "public"."orders"
  ADD COLUMN "discount" integer NOT NULL DEFAULT 0;

ALTER TABLE "public"."orders"
  ADD COLUMN "shipping" integer NOT NULL DEFAULT 0;

ALTER TABLE "public"."orders"
  ADD COLUMN "total" integer NOT NULL;

ALTER TABLE "public"."orders"
  ADD COLUMN "razorpay_order_id" text;

ALTER TABLE "public"."orders"
  ADD COLUMN "razorpay_payment_id" text;

ALTER TABLE "public"."orders"
  ADD COLUMN "shipment_id" text;

ALTER TABLE "public"."orders"
  ADD COLUMN "awb" text;

ALTER TABLE "public"."orders"
  ADD COLUMN "courier" text;

ALTER TABLE "public"."orders"
  ADD COLUMN "created_at" timestamp WITH time zone NOT NULL DEFAULT now();

ALTER TABLE "public"."orders"
  ADD COLUMN "checkout_idempotency_key" uuid;

ALTER TABLE "public"."orders"
  ADD COLUMN "checkout_fingerprint" text;

ALTER TABLE "public"."orders"
  ADD COLUMN "stock_released_at" timestamp WITH time zone;

ALTER TABLE "public"."orders"
  ADD COLUMN "shiprocket_order_id" text;

ALTER TABLE "public"."orders"
  ADD COLUMN "shipment_creation_status" text NOT NULL DEFAULT 'PENDING'::text;

ALTER TABLE "public"."orders"
  ADD COLUMN "shipment_creation_error" text;

ALTER TABLE "public"."orders"
  ADD COLUMN "shipment_created_at" timestamp WITH time zone;

ALTER TABLE "public"."orders"
  ADD CONSTRAINT "orders_discount_check" CHECK ((discount >= 0));

ALTER TABLE "public"."orders"
  ADD CONSTRAINT "orders_shipment_creation_status_check"
    CHECK ((shipment_creation_status = ANY (ARRAY['PENDING'::text, 'CREATING'::text, 'CREATED'::text, 'FAILED'::text, 'UNKNOWN'::text])));

ALTER TABLE "public"."orders"
  ADD CONSTRAINT "orders_shipping_check" CHECK ((shipping >= 0));

ALTER TABLE "public"."orders"
  ADD CONSTRAINT "orders_subtotal_check" CHECK ((subtotal >= 0));

ALTER TABLE "public"."orders"
  ADD CONSTRAINT "orders_total_check" CHECK ((total >= 0));

CREATE UNIQUE INDEX orders_checkout_idempotency_key_uidx ON public.orders USING btree (checkout_idempotency_key)
  WHERE (checkout_idempotency_key IS NOT NULL);

CREATE INDEX orders_created_idx ON public.orders USING btree (created_at DESC);

CREATE UNIQUE INDEX orders_shiprocket_order_id_unique ON public.orders USING btree (shiprocket_order_id)
  WHERE (shiprocket_order_id IS NOT NULL);

CREATE POLICY "Admins manage orders" ON "public"."orders"
  FOR ALL
  TO "authenticated"
  USING (( SELECT public.is_admin() AS is_admin))
  WITH CHECK (( SELECT public.is_admin() AS is_admin));

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."orders" TO "anon", "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."orders" TO "service_role";

REVOKE ALL ON TABLE "public"."orders" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."orders" TO "postgres";
