
-- Preserve existing orders: their shipping charge defaults to zero.
alter table public.orders
  add column if not exists shipping_charge bigint not null default 0;

-- Extend checkout without copying or replacing the existing stock logic.
create or replace function public.create_checkout_order(
  p_request_key uuid,
  p_fingerprint text,
  p_order_number text,
  p_customer jsonb,
  p_address jsonb,
  p_items jsonb,
  p_shipping_charge bigint
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
  v_order_id uuid;
  v_existing boolean;
  v_order public.orders%rowtype;
begin
  if p_shipping_charge is null
     or p_shipping_charge < 0
     or p_shipping_charge > 1000000 then
    raise exception 'Invalid shipping charge'
      using errcode = '22023';
  end if;

  -- Call the existing function, preserving its stock and idempotency logic.
  v_result := public.create_checkout_order(
    p_request_key,
    p_fingerprint,
    p_order_number,
    p_customer,
    p_address,
    p_items
  );

  v_order_id := (v_result->>'id')::uuid;
  v_existing := coalesce((v_result->>'existing')::boolean, false);

  -- Set shipping only once. Retries retain the original order amount.
  if not v_existing then
    update public.orders
    set shipping_charge = p_shipping_charge,
        total = subtotal + p_shipping_charge
    where id = v_order_id
      and subtotal + p_shipping_charge <= 11000000;

    if not found then
      raise exception 'Order total outside supported range'
        using errcode = '22023';
    end if;
  end if;

  select * into strict v_order
  from public.orders
  where id = v_order_id;

  return jsonb_build_object(
    'id', v_order.id,
    'order_number', v_order.order_number,
    'subtotal', v_order.subtotal,
    'shipping_charge', v_order.shipping_charge,
    'total', v_order.total,
    'razorpay_order_id', v_order.razorpay_order_id,
    'payment_status', v_order.payment_status,
    'status', v_order.status,
    'existing', v_existing
  );
end;
$$;

revoke all on function public.create_checkout_order(
  uuid, text, text, jsonb, jsonb, jsonb, bigint
) from public, anon, authenticated;

grant execute on function public.create_checkout_order(
  uuid, text, text, jsonb, jsonb, jsonb, bigint
) to service_role;
