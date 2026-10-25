CREATE OR REPLACE FUNCTION public.claim_shiprocket_order (
  p_order_id uuid
)
  RETURNS boolean
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO 'public'
  AS $function$
declare
  affected integer;
begin
  update public.orders
  set
    shipment_creation_status = 'CREATING',
    shipment_creation_error = null
  where id = p_order_id
    and payment_status = 'PAID'
    and status <> 'REFUND_PENDING'
    and shipment_id is null
    and shiprocket_order_id is null
    and shipment_creation_status = 'PENDING';

  get diagnostics affected = row_count;
  return affected = 1;
end;
$function$;

GRANT EXECUTE ON FUNCTION "public"."claim_shiprocket_order"(uuid) TO "service_role";

REVOKE ALL ON FUNCTION "public"."claim_shiprocket_order"(uuid) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."claim_shiprocket_order"(uuid) TO "postgres";

REVOKE ALL ON FUNCTION "public"."claim_shiprocket_order"(uuid) FROM PUBLIC, "anon", "authenticated";
