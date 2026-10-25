CREATE OR REPLACE FUNCTION public.create_checkout_order (
  p_request_key  uuid,
  p_fingerprint  text,
  p_order_number text,
  p_customer     jsonb,
  p_address      jsonb,
  p_items        jsonb
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  v_existing public.orders%rowtype;
  v_customer_id uuid;
  v_address_id uuid;
  v_order_id uuid;
  v_total bigint := 0;
  v_line record;
  v_variant public.product_variants%rowtype;
  v_product public.products%rowtype;
  v_count integer := 0;
begin
  if p_request_key is null or p_fingerprint is null
     or length(p_fingerprint) <> 64
     or p_order_number is null
     or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) < 1
     or jsonb_array_length(p_items) > 30 then
    raise exception 'Invalid checkout payload'
      using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_request_key::text, 0)
  );

  select * into v_existing
  from public.orders
  where checkout_idempotency_key = p_request_key;

  if found then
    if v_existing.checkout_fingerprint is distinct from p_fingerprint then
      raise exception 'Idempotency key reused with different checkout data'
        using errcode = '22023';
    end if;

    return jsonb_build_object(
      'id', v_existing.id,
      'order_number', v_existing.order_number,
      'subtotal', v_existing.total,
      'razorpay_order_id', v_existing.razorpay_order_id,
      'payment_status', v_existing.payment_status,
      'status', v_existing.status,
      'existing', true
    );
  end if;

  -- Reserve stock under deterministic variant locks.
  for v_line in
    select
      v.id as variant_id,
      sum((i->>'quantity')::integer)::integer as quantity
    from jsonb_array_elements(p_items) i
    join public.products p
      on p.slug = i->>'slug' and p.is_active
    join public.product_variants v
      on v.product_id = p.id
      and v.weight = i->>'weight'
      and v.is_active
    group by v.id
    order by v.id
  loop
    v_count := v_count + 1;

    select * into v_variant
    from public.product_variants
    where id = v_line.variant_id
    for update;

    if v_variant.stock_quantity is not null
       and v_variant.stock_quantity < v_line.quantity then
      raise exception 'INSUFFICIENT_STOCK'
        using errcode = 'P0001';
    end if;

    if v_variant.stock_quantity is not null then
      update public.product_variants
      set stock_quantity = stock_quantity - v_line.quantity,
          updated_at = now()
      where id = v_variant.id;

      insert into public.inventory_movements(
        variant_id, quantity_delta, note
      )
      values (
        v_variant.id, -v_line.quantity, 'Reserved for checkout'
      );
    end if;

    v_total := v_total + v_variant.price::bigint * v_line.quantity;

    if v_total > 10000000 then
      raise exception 'Order total outside supported range'
        using errcode = '22023';
    end if;
  end loop;

  if v_count = 0 then
    raise exception 'One or more items are unavailable'
      using errcode = '22023';
  end if;

  if v_count <> (
    select count(distinct (i->>'slug') || ':' || (i->>'weight'))
    from jsonb_array_elements(p_items) i
  )
  or exists (
    select 1
    from jsonb_array_elements(p_items) i
    where coalesce(i->>'quantity', '') !~ '^[1-9][0-9]{0,1}$'
       or (i->>'quantity')::integer > 50
       or coalesce(i->>'slug', '') !~ '^[a-z0-9-]{1,100}$'
       or coalesce(i->>'weight', '') not in ('250g', '500g', '1kg')
  ) then
    raise exception 'One or more items are unavailable'
      using errcode = '22023';
  end if;

  -- Authenticated checkout: require the exact customer/user association
  -- supplied by the trusted API after validating the Supabase access token.
  if nullif(p_customer->>'_authUserId', '') is not null then
    select c.id
    into v_customer_id
    from public.customers c
    where c.id = nullif(p_customer->>'_customerId', '')::uuid
      and c.auth_user_id =
          nullif(p_customer->>'_authUserId', '')::uuid
    for update;

    if v_customer_id is null then
      raise exception 'Authenticated customer mismatch'
        using errcode = '42501';
    end if;
  else
    -- Guest checkout retains the existing database behavior.
    insert into public.customers(full_name, phone, email)
    values (
      p_customer->>'fullName',
      p_customer->>'phone',
      nullif(p_customer->>'email', '')
    )
    returning id into v_customer_id;
  end if;

  insert into public.addresses(
    customer_id, line1, line2, area, city, state, pincode
  )
  values (
    v_customer_id,
    p_address->>'line1',
    nullif(p_address->>'line2', ''),
    nullif(p_address->>'area', ''),
    p_address->>'city',
    p_address->>'state',
    p_address->>'pincode'
  )
  returning id into v_address_id;

  insert into public.orders(
    order_number, customer_id, address_id, status, payment_status,
    subtotal, total, checkout_idempotency_key, checkout_fingerprint
  )
  values (
    p_order_number, v_customer_id, v_address_id,
    'PAYMENT_PENDING', 'PENDING', v_total, v_total,
    p_request_key, p_fingerprint
  )
  returning id into v_order_id;

  for v_line in
    select
      p.id as product_id,
      p.slug,
      p.name,
      v.id as variant_id,
      v.weight,
      v.price,
      sum((i->>'quantity')::integer)::integer as quantity
    from jsonb_array_elements(p_items) i
    join public.products p
      on p.slug = i->>'slug' and p.is_active
    join public.product_variants v
      on v.product_id = p.id
      and v.weight = i->>'weight'
      and v.is_active
    group by p.id, p.slug, p.name, v.id, v.weight, v.price
    order by v.id
  loop
    insert into public.order_items(
      order_id, variant_id, product_name, weight,
      unit_price, quantity, line_total
    )
    values (
      v_order_id, v_line.variant_id, v_line.name, v_line.weight,
      v_line.price, v_line.quantity,
      (v_line.price::bigint * v_line.quantity)::integer
    );
  end loop;

  return jsonb_build_object(
    'id', v_order_id,
    'order_number', p_order_number,
    'subtotal', v_total,
    'razorpay_order_id', null,
    'payment_status', 'PENDING',
    'status', 'PAYMENT_PENDING',
    'existing', false
  );
end;
$function$;

CREATE OR REPLACE FUNCTION public.create_checkout_order (
  p_request_key     uuid,
  p_fingerprint     text,
  p_order_number    text,
  p_customer        jsonb,
  p_address         jsonb,
  p_items           jsonb,
  p_shipping_charge bigint
)
  RETURNS jsonb
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
DECLARE
  v_result jsonb;
  v_order_id uuid;
  v_existing boolean;
  v_subtotal bigint;
  v_shipping bigint;
  v_total bigint;
BEGIN
  IF p_shipping_charge IS NULL
     OR p_shipping_charge < 0
     OR p_shipping_charge > 1000000 THEN
    RAISE EXCEPTION 'Invalid shipping charge';
  END IF;

  v_result := public.create_checkout_order(
    p_request_key,
    p_fingerprint,
    p_order_number,
    p_customer,
    p_address,
    p_items
  );

  IF v_result IS NULL OR NOT (v_result ? 'id') THEN
    RETURN v_result;
  END IF;

  v_order_id := (v_result ->> 'id')::uuid;
  v_existing :=
    COALESCE((v_result ->> 'existing')::boolean, false);

  -- A retry must retain the original shipping quote.
  IF NOT v_existing THEN
    UPDATE public.orders
    SET shipping = p_shipping_charge::integer,
        total = subtotal + p_shipping_charge
    WHERE id = v_order_id;
  END IF;

  SELECT o.subtotal, o.shipping, o.total
  INTO v_subtotal, v_shipping, v_total
  FROM public.orders AS o
  WHERE o.id = v_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Checkout order not found';
  END IF;

  RETURN v_result || jsonb_build_object(
    'id', v_order_id,
    'subtotal', v_subtotal,
    'shipping', v_shipping,
    'total', v_total,
    'existing', v_existing
  );
END;
$function$;

GRANT EXECUTE ON FUNCTION "public"."create_checkout_order"(uuid, text, text, jsonb, jsonb, jsonb) TO "service_role";

GRANT EXECUTE ON FUNCTION "public"."create_checkout_order"(uuid, text, text, jsonb, jsonb, jsonb, bigint) TO "service_role";

REVOKE ALL ON FUNCTION "public"."create_checkout_order"(uuid, text, text, jsonb, jsonb, jsonb) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."create_checkout_order"(uuid, text, text, jsonb, jsonb, jsonb) TO "postgres";

REVOKE ALL ON FUNCTION "public"."create_checkout_order"(uuid, text, text, jsonb, jsonb, jsonb, bigint) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."create_checkout_order"(uuid, text, text, jsonb, jsonb, jsonb, bigint) TO "postgres";

REVOKE ALL ON FUNCTION "public"."create_checkout_order"(uuid, text, text, jsonb, jsonb, jsonb) FROM PUBLIC, "anon", "authenticated";

REVOKE ALL ON FUNCTION "public"."create_checkout_order"(uuid, text, text, jsonb, jsonb, jsonb, bigint) FROM PUBLIC, "anon", "authenticated";
