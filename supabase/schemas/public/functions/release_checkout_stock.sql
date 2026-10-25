CREATE OR REPLACE FUNCTION public.release_checkout_stock (
  p_order_id         uuid,
  p_terminal_expired boolean DEFAULT false
)
  RETURNS boolean
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;

GRANT EXECUTE ON FUNCTION "public"."release_checkout_stock"(uuid, boolean) TO "service_role";

REVOKE ALL ON FUNCTION "public"."release_checkout_stock"(uuid, boolean) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."release_checkout_stock"(uuid, boolean) TO "postgres";

REVOKE ALL ON FUNCTION "public"."release_checkout_stock"(uuid, boolean) FROM PUBLIC, "anon", "authenticated";
