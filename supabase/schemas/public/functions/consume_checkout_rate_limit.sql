CREATE OR REPLACE FUNCTION public.consume_checkout_rate_limit (
  p_identity_hash text,
  p_now           timestamp with time zone DEFAULT now()
)
  RETURNS boolean
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;

GRANT EXECUTE ON FUNCTION "public"."consume_checkout_rate_limit"(text, timestamp WITH time zone) TO "service_role";

REVOKE ALL ON FUNCTION "public"."consume_checkout_rate_limit"(text, timestamp WITH time zone) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."consume_checkout_rate_limit"(text, timestamp WITH time zone) TO "postgres";

REVOKE ALL ON FUNCTION "public"."consume_checkout_rate_limit"(text, timestamp WITH time zone) FROM PUBLIC, "anon", "authenticated";
