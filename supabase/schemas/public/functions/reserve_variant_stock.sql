CREATE OR REPLACE FUNCTION public.reserve_variant_stock (
  p_variant_id uuid,
  p_quantity   integer
)
  RETURNS boolean
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
  current_stock integer;
begin
  if p_quantity is null or p_quantity < 1 then
    raise exception 'Quantity must be a positive integer';
  end if;

  select v.stock_quantity into current_stock
  from public.product_variants v
  where v.id = p_variant_id and v.is_active
  for update;

  if not found then
    return false;
  end if;
  if current_stock is null then
    return true;
  end if;
  if current_stock < p_quantity then
    return false;
  end if;

  update public.product_variants
    set stock_quantity = current_stock - p_quantity, updated_at = now()
    where id = p_variant_id;
  insert into public.inventory_movements(variant_id, quantity_delta, note)
    values (p_variant_id, -p_quantity, 'Reserved for order');
  return true;
end;
$function$;

GRANT EXECUTE ON FUNCTION "public"."reserve_variant_stock"(uuid, integer) TO "service_role";

REVOKE ALL ON FUNCTION "public"."reserve_variant_stock"(uuid, integer) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."reserve_variant_stock"(uuid, integer) TO "postgres";

REVOKE ALL ON FUNCTION "public"."reserve_variant_stock"(uuid, integer) FROM PUBLIC, "anon", "authenticated";
