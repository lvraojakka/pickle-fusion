
-- Prevent duplicate customer addresses during checkout.
-- Reuse existing addresses whenever the customer checks out
-- with an address that is already saved.

-- 1. Prevent duplicate addresses at database level.
CREATE UNIQUE INDEX IF NOT EXISTS addresses_unique_per_customer
ON public.addresses (
  customer_id,
  lower(trim(line1)),
  lower(trim(coalesce(line2, ''))),
  lower(trim(coalesce(area, ''))),
  lower(trim(city)),
  lower(trim(state)),
  trim(pincode)
);


-- 2. Update the original 6-parameter checkout function.
CREATE OR REPLACE FUNCTION public.create_checkout_order(
  p_request_key uuid,
  p_fingerprint text,
  p_order_number text,
  p_customer jsonb,
  p_address jsonb,
  p_items jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_existing public.orders%rowtype;
  v_customer_id uuid;
  v_address_id uuid;
  v_order_id uuid;
  v_total bigint := 0;
  v_line record;
  v_variant public.product_variants%rowtype;
  v_product public.products%rowtype;
  v_count integer := 0;
BEGIN
  IF p_request_key IS NULL OR p_fingerprint IS NULL
     OR length(p_fingerprint) <> 64
     OR p_order_number IS NULL
     OR jsonb_typeof(p_items) <> 'array'
     OR jsonb_array_length(p_items) < 1
     OR jsonb_array_length(p_items) > 30 THEN
    RAISE EXCEPTION 'Invalid checkout payload'
      USING errcode = '22023';
  END IF;

  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_request_key::text, 0)
  );

  SELECT * INTO v_existing
  FROM public.orders
  WHERE checkout_idempotency_key = p_request_key;

  IF FOUND THEN
    IF v_existing.checkout_fingerprint IS DISTINCT FROM p_fingerprint THEN
      RAISE EXCEPTION 'Idempotency key reused with different checkout data'
        USING errcode = '22023';
    END IF;

    RETURN jsonb_build_object(
      'id', v_existing.id,
      'order_number', v_existing.order_number,
      'subtotal', v_existing.total,
      'razorpay_order_id', v_existing.razorpay_order_id,
      'payment_status', v_existing.payment_status,
      'status', v_existing.status,
      'existing', true
    );
  END IF;

  -- Reserve stock under deterministic variant locks.
  FOR v_line IN
    SELECT
      v.id AS variant_id,
      sum((i->>'quantity')::integer)::integer AS quantity
    FROM jsonb_array_elements(p_items) i
    JOIN public.products p
      ON p.slug = i->>'slug' AND p.is_active
    JOIN public.product_variants v
      ON v.product_id = p.id
      AND v.weight = i->>'weight'
      AND v.is_active
    GROUP BY v.id
    ORDER BY v.id
  LOOP
    v_count := v_count + 1;

    SELECT * INTO v_variant
    FROM public.product_variants
    WHERE id = v_line.variant_id
    FOR UPDATE;

    IF v_variant.stock_quantity IS NOT NULL
       AND v_variant.stock_quantity < v_line.quantity THEN
      RAISE EXCEPTION 'INSUFFICIENT_STOCK'
        USING errcode = 'P0001';
    END IF;

    IF v_variant.stock_quantity IS NOT NULL THEN
      UPDATE public.product_variants
      SET stock_quantity = stock_quantity - v_line.quantity,
          updated_at = now()
      WHERE id = v_variant.id;

      INSERT INTO public.inventory_movements(
        variant_id, quantity_delta, note
      )
      VALUES (
        v_variant.id, -v_line.quantity, 'Reserved for checkout'
      );
    END IF;

    v_total := v_total + v_variant.price::bigint * v_line.quantity;

    IF v_total > 10000000 THEN
      RAISE EXCEPTION 'Order total outside supported range'
        USING errcode = '22023';
    END IF;
  END LOOP;

  IF v_count = 0 THEN
    RAISE EXCEPTION 'One or more items are unavailable'
      USING errcode = '22023';
  END IF;

  IF v_count <> (
    SELECT count(DISTINCT (i->>'slug') || ':' || (i->>'weight'))
    FROM jsonb_array_elements(p_items) i
  )
  OR EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_items) i
    WHERE coalesce(i->>'quantity', '') !~ '^[1-9][0-9]{0,1}$'
       OR (i->>'quantity')::integer > 50
       OR coalesce(i->>'slug', '') !~ '^[a-z0-9-]{1,100}$'
       OR coalesce(i->>'weight', '') NOT IN ('250g', '500g', '1kg')
  ) THEN
    RAISE EXCEPTION 'One or more items are unavailable'
      USING errcode = '22023';
  END IF;

  -- Validate authenticated customer.
  IF nullif(p_customer->>'_authUserId', '') IS NOT NULL THEN
    SELECT c.id
    INTO v_customer_id
    FROM public.customers c
    WHERE c.id = nullif(p_customer->>'_customerId', '')::uuid
      AND c.auth_user_id =
          nullif(p_customer->>'_authUserId', '')::uuid
    FOR UPDATE;

    IF v_customer_id IS NULL THEN
      RAISE EXCEPTION 'Authenticated customer mismatch'
        USING errcode = '42501';
    END IF;
  ELSE
    -- Guest checkout retains existing behavior.
    INSERT INTO public.customers(full_name, phone, email)
    VALUES (
      p_customer->>'fullName',
      p_customer->>'phone',
      nullif(p_customer->>'email', '')
    )
    RETURNING id INTO v_customer_id;
  END IF;

  -- 3. Reuse an existing address instead of creating duplicates.
  -- Lock address operations for this customer.
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_customer_id::text || ':address', 0)
  );

  -- If checkout supplies an address ID, verify ownership.
  IF nullif(p_address->>'id', '') IS NOT NULL THEN

    SELECT a.id
    INTO v_address_id
    FROM public.addresses a
    WHERE a.id = (p_address->>'id')::uuid
      AND a.customer_id = v_customer_id;

    IF v_address_id IS NULL THEN
      RAISE EXCEPTION 'Invalid customer address'
        USING errcode = '42501';
    END IF;

  ELSE

    -- Find an existing matching address.
    SELECT a.id
    INTO v_address_id
    FROM public.addresses a
    WHERE a.customer_id = v_customer_id
      AND lower(trim(a.line1)) =
          lower(trim(coalesce(p_address->>'line1', '')))
      AND lower(trim(coalesce(a.line2, ''))) =
          lower(trim(coalesce(p_address->>'line2', '')))
      AND lower(trim(coalesce(a.area, ''))) =
          lower(trim(coalesce(p_address->>'area', '')))
      AND lower(trim(a.city)) =
          lower(trim(coalesce(p_address->>'city', '')))
      AND lower(trim(a.state)) =
          lower(trim(coalesce(p_address->>'state', '')))
      AND trim(a.pincode) =
          trim(coalesce(p_address->>'pincode', ''))
    LIMIT 1;

    -- Insert only when no matching address exists.
    IF v_address_id IS NULL THEN

      INSERT INTO public.addresses(
        customer_id,
        line1,
        line2,
        area,
        city,
        state,
        pincode
      )
      VALUES (
        v_customer_id,
        p_address->>'line1',
        nullif(p_address->>'line2', ''),
        nullif(p_address->>'area', ''),
        p_address->>'city',
        p_address->>'state',
        p_address->>'pincode'
      )
      RETURNING id INTO v_address_id;

    END IF;

  END IF;

  -- 4. Create order.
  INSERT INTO public.orders(
    order_number,
    customer_id,
    address_id,
    status,
    payment_status,
    subtotal,
    total,
    checkout_idempotency_key,
    checkout_fingerprint
  )
  VALUES (
    p_order_number,
    v_customer_id,
    v_address_id,
    'PAYMENT_PENDING',
    'PENDING',
    v_total,
    v_total,
    p_request_key,
    p_fingerprint
  )
  RETURNING id INTO v_order_id;

  -- 5. Create order items.
  FOR v_line IN
    SELECT
      p.id AS product_id,
      p.slug,
      p.name,
      v.id AS variant_id,
      v.weight,
      v.price,
      sum((i->>'quantity')::integer)::integer AS quantity
    FROM jsonb_array_elements(p_items) i
    JOIN public.products p
      ON p.slug = i->>'slug' AND p.is_active
    JOIN public.product_variants v
      ON v.product_id = p.id
      AND v.weight = i->>'weight'
      AND v.is_active
    GROUP BY p.id, p.slug, p.name, v.id, v.weight, v.price
    ORDER BY v.id
  LOOP
    INSERT INTO public.order_items(
      order_id,
      variant_id,
      product_name,
      weight,
      unit_price,
      quantity,
      line_total
    )
    VALUES (
      v_order_id,
      v_line.variant_id,
      v_line.name,
      v_line.weight,
      v_line.price,
      v_line.quantity,
      (v_line.price::bigint * v_line.quantity)::integer
    );
  END LOOP;

  RETURN jsonb_build_object(
    'id', v_order_id,
    'order_number', p_order_number,
    'subtotal', v_total,
    'razorpay_order_id', null,
    'payment_status', 'PENDING',
    'status', 'PAYMENT_PENDING',
    'existing', false
  );
END;
$function$;


-- 6. Restrict execution to the trusted server-side role.
REVOKE ALL ON FUNCTION public.create_checkout_order(
  uuid, text, text, jsonb, jsonb, jsonb
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.create_checkout_order(
  uuid, text, text, jsonb, jsonb, jsonb
) TO service_role;
