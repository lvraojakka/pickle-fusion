-- Checkout is a single database transaction: validation, price calculation,
-- stock reservation and all PII/order writes either commit together or roll back.
alter table public.orders add column if not exists checkout_idempotency_key uuid;
alter table public.orders add column if not exists checkout_fingerprint text;
create unique index if not exists orders_checkout_idempotency_key_uidx
  on public.orders(checkout_idempotency_key) where checkout_idempotency_key is not null;

create or replace function public.create_checkout_order(
  p_request_key uuid,
  p_fingerprint text,
  p_order_number text,
  p_customer jsonb,
  p_address jsonb,
  p_items jsonb
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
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
  if p_request_key is null or p_fingerprint is null or length(p_fingerprint) <> 64
     or p_order_number is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'Invalid checkout payload' using errcode = '22023';
  end if;

  -- A same-key request is serialized, and a key cannot silently be reused for
  -- changed contact, address or cart contents.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_request_key::text, 0));
  select * into v_existing from public.orders where checkout_idempotency_key = p_request_key;
  if found then
    if v_existing.checkout_fingerprint is distinct from p_fingerprint then
      raise exception 'Idempotency key reused with different checkout data' using errcode = '22023';
    end if;
    return jsonb_build_object('id', v_existing.id, 'order_number', v_existing.order_number,
      'subtotal', v_existing.total, 'razorpay_order_id', v_existing.razorpay_order_id,
      'payment_status',v_existing.payment_status,'status',v_existing.status,'existing', true);
  end if;

  -- Acquire every relevant variant lock in deterministic UUID order before any
  -- writes. Aggregate duplicate cart lines before checking/reserving stock.
  for v_line in
    select v.id as variant_id, sum((i->>'quantity')::integer)::integer as quantity
    from jsonb_array_elements(p_items) i
    join public.products p on p.slug = i->>'slug' and p.is_active
    join public.product_variants v on v.product_id = p.id and v.weight = i->>'weight' and v.is_active
    group by v.id order by v.id
  loop
    v_count := v_count + 1;
    select * into v_variant from public.product_variants where id = v_line.variant_id for update;
    if v_variant.stock_quantity is not null and v_variant.stock_quantity < v_line.quantity then
      raise exception 'INSUFFICIENT_STOCK' using errcode = 'P0001';
    end if;
    if v_variant.stock_quantity is not null then
      update public.product_variants set stock_quantity = stock_quantity - v_line.quantity, updated_at = now()
        where id = v_variant.id;
      insert into public.inventory_movements(variant_id, quantity_delta, note)
        values (v_variant.id, -v_line.quantity, 'Reserved for checkout');
    end if;
    v_total := v_total + v_variant.price::bigint * v_line.quantity;
    if v_total > 10000000 then raise exception 'Order total outside supported range' using errcode = '22023'; end if;
  end loop;
  if v_count = 0 then raise exception 'One or more items are unavailable' using errcode = '22023'; end if;

  -- Detect any malformed/unresolved lines (the join above would otherwise skip them).
  if v_count <> (select count(distinct (i->>'slug') || ':' || (i->>'weight')) from jsonb_array_elements(p_items) i)
     or exists(select 1 from jsonb_array_elements(p_items) i where
       coalesce(i->>'quantity','') !~ '^[1-9][0-9]{0,1}$' or (i->>'quantity')::integer > 50
       or coalesce(i->>'slug','') !~ '^[a-z0-9-]{1,100}$'
       or coalesce(i->>'weight','') not in ('250g','500g','1kg')) then
    raise exception 'One or more items are unavailable' using errcode = '22023';
  end if;

  -- Reuse an existing customer when the mobile number matches.
  -- Lock checkouts for the same normalized 10-digit number.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(
      pg_catalog.right(
        pg_catalog.regexp_replace(
          coalesce(p_customer->>'phone', ''),
          '[^0-9]', '', 'g'
        ),
        10
      ),
      0
    )
  );

  -- Find an existing customer using the last 10 digits of the phone.
  select c.id
  into v_customer_id
  from public.customers c
  where length(
    pg_catalog.regexp_replace(
      coalesce(c.phone, ''),
      '[^0-9]', '', 'g'
    )
  ) >= 10
    and length(
      pg_catalog.regexp_replace(
        coalesce(p_customer->>'phone', ''),
        '[^0-9]', '', 'g'
      )
    ) >= 10
    and pg_catalog.right(
      pg_catalog.regexp_replace(
        coalesce(c.phone, ''),
        '[^0-9]', '', 'g'
      ),
      10
    ) = pg_catalog.right(
      pg_catalog.regexp_replace(
        coalesce(p_customer->>'phone', ''),
        '[^0-9]', '', 'g'
      ),
      10
    )
  order by c.created_at asc, c.id asc
  limit 1
  for update;

  -- Create a customer only if no matching phone exists.
  if v_customer_id is null then
    insert into public.customers (
      full_name,
      phone,
      email
    )
    values (
      p_customer->>'fullName',
      p_customer->>'phone',
      nullif(p_customer->>'email', '')
    )
    returning id into v_customer_id;
  end if;
  insert into public.addresses(customer_id,line1,line2,area,city,state,pincode)
  values (v_customer_id,p_address->>'line1',nullif(p_address->>'line2',''),nullif(p_address->>'area',''),
    p_address->>'city',p_address->>'state',p_address->>'pincode') returning id into v_address_id;
  insert into public.orders(order_number,customer_id,address_id,status,payment_status,subtotal,total,
    checkout_idempotency_key,checkout_fingerprint)
  values (p_order_number,v_customer_id,v_address_id,'PAYMENT_PENDING','PENDING',v_total,v_total,p_request_key,p_fingerprint)
  returning id into v_order_id;

  for v_line in
    select p.id as product_id,p.slug,p.name,v.id as variant_id,v.weight,v.price,
      sum((i->>'quantity')::integer)::integer as quantity
    from jsonb_array_elements(p_items) i
    join public.products p on p.slug=i->>'slug' and p.is_active
    join public.product_variants v on v.product_id=p.id and v.weight=i->>'weight' and v.is_active
    group by p.id,p.slug,p.name,v.id,v.weight,v.price order by v.id
  loop
    insert into public.order_items(order_id,variant_id,product_name,weight,unit_price,quantity,line_total)
    values(v_order_id,v_line.variant_id,v_line.name,v_line.weight,v_line.price,v_line.quantity,(v_line.price::bigint*v_line.quantity)::integer);
  end loop;
  return jsonb_build_object('id',v_order_id,'order_number',p_order_number,'subtotal',v_total,
    'razorpay_order_id',null,'payment_status','PENDING','status','PAYMENT_PENDING','existing',false);
end;
$$;
revoke all on function public.create_checkout_order(uuid,text,text,jsonb,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.create_checkout_order(uuid,text,text,jsonb,jsonb,jsonb) to service_role;

create or replace function public.link_checkout_payment_order(p_order_id uuid, p_razorpay_order_id text)
returns text language plpgsql security definer set search_path = '' as $$
declare v_id text;
begin
  update public.orders set razorpay_order_id = coalesce(razorpay_order_id,p_razorpay_order_id)
  where id=p_order_id and (razorpay_order_id is null or razorpay_order_id=p_razorpay_order_id)
  returning razorpay_order_id into v_id;
  if v_id is null then raise exception 'Payment order link conflict'; end if;
  return v_id;
end;
$$;
revoke all on function public.link_checkout_payment_order(uuid,text) from public, anon, authenticated;
grant execute on function public.link_checkout_payment_order(uuid,text) to service_role;

-- Releasing reservation after gateway setup failure is safe to retry and avoids
-- restoring tracked inventory twice.
alter table public.orders add column if not exists stock_released_at timestamptz;
create or replace function public.release_checkout_stock(p_order_id uuid,p_terminal_expired boolean default false)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_item record;
begin
  update public.orders set stock_released_at=now(),status='CANCELLED',payment_status='FAILED'
    where id=p_order_id and stock_released_at is null and payment_status in ('PENDING','FAILED')
      and (razorpay_order_id is null or p_terminal_expired);
  if not found then return false; end if;
  for v_item in select variant_id,sum(quantity)::integer quantity from public.order_items
    where order_id=p_order_id and variant_id is not null group by variant_id order by variant_id loop
    update public.product_variants set stock_quantity=stock_quantity+v_item.quantity,updated_at=now()
      where id=v_item.variant_id and stock_quantity is not null;
    if found then insert into public.inventory_movements(variant_id,quantity_delta,note)
      values(v_item.variant_id,v_item.quantity,'Released failed checkout reservation'); end if;
  end loop;
  return true;
end;
$$;
revoke all on function public.release_checkout_stock(uuid,boolean) from public, anon, authenticated;
grant execute on function public.release_checkout_stock(uuid,boolean) to service_role;

-- Pseudonymous fixed-window limiter. It stores only a keyed IP digest (never
-- the raw client address); periodic cleanup should delete buckets older than a day.
create table if not exists public.checkout_rate_limits(
  identity_hash text not null,
  window_start timestamptz not null,
  request_count integer not null default 0,
  primary key(identity_hash,window_start)
);
alter table public.checkout_rate_limits enable row level security;
create or replace function public.consume_checkout_rate_limit(p_identity_hash text,p_now timestamptz default now())
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  if p_identity_hash is null or p_identity_hash !~ '^[a-f0-9]{64}$' then return false; end if;
  insert into public.checkout_rate_limits(identity_hash,window_start,request_count)
  values(p_identity_hash,date_trunc('hour',p_now) + floor(extract(minute from p_now)/10)*interval '10 minutes',1)
  on conflict(identity_hash,window_start) do update
    set request_count=public.checkout_rate_limits.request_count+1
  returning request_count into v_count;
  return v_count <= 8;
end;
$$;
revoke all on function public.consume_checkout_rate_limit(text,timestamptz) from public,anon,authenticated;
grant execute on function public.consume_checkout_rate_limit(text,timestamptz) to service_role;
