CREATE OR REPLACE FUNCTION public.admin_set_variant_stock (
  p_variant_id uuid,
  p_stock      integer
)
  RETURNS integer
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare previous_stock integer;
begin
  if not (select public.is_admin()) then raise exception 'Administrator access required'; end if;
  if p_stock is null or p_stock < 0 then raise exception 'Stock must be zero or a positive integer'; end if;
  select stock_quantity into previous_stock from public.product_variants where id=p_variant_id for update;
  if not found then raise exception 'Variant not found'; end if;
  update public.product_variants set stock_quantity=p_stock, updated_at=now() where id=p_variant_id;
  insert into public.inventory_movements(variant_id,quantity_delta,note)
    values (p_variant_id,p_stock-coalesce(previous_stock,0),'Admin stock adjustment');
  return p_stock;
end;
$function$;

GRANT EXECUTE ON FUNCTION "public"."admin_set_variant_stock"(uuid, integer) TO "authenticated";

GRANT EXECUTE ON FUNCTION "public"."admin_set_variant_stock"(uuid, integer) TO "service_role";

REVOKE ALL ON FUNCTION "public"."admin_set_variant_stock"(uuid, integer) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."admin_set_variant_stock"(uuid, integer) TO "postgres";

REVOKE ALL ON FUNCTION "public"."admin_set_variant_stock"(uuid, integer) FROM PUBLIC, "anon";
