CREATE OR REPLACE FUNCTION public.link_checkout_payment_order (
  p_order_id          uuid,
  p_razorpay_order_id text
)
  RETURNS text
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare v_id text;
begin
  update public.orders set razorpay_order_id = coalesce(razorpay_order_id,p_razorpay_order_id)
  where id=p_order_id and (razorpay_order_id is null or razorpay_order_id=p_razorpay_order_id)
  returning razorpay_order_id into v_id;
  if v_id is null then raise exception 'Payment order link conflict'; end if;
  return v_id;
end;
$function$;

GRANT EXECUTE ON FUNCTION "public"."link_checkout_payment_order"(uuid, text) TO "service_role";

REVOKE ALL ON FUNCTION "public"."link_checkout_payment_order"(uuid, text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."link_checkout_payment_order"(uuid, text) TO "postgres";

REVOKE ALL ON FUNCTION "public"."link_checkout_payment_order"(uuid, text) FROM PUBLIC, "anon", "authenticated";
