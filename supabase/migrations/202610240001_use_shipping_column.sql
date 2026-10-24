-- Keep the existing shipping values before removing the old column.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'orders'
      AND column_name = 'shipping_charge'
  ) THEN
    EXECUTE '
      UPDATE public.orders
      SET shipping = shipping_charge::integer
      WHERE shipping IS DISTINCT FROM shipping_charge::integer
    ';
  END IF;
END;
$$;

-- Keep the existing RPC parameter name for API compatibility,
-- but store and return shipping through the shipping column.
CREATE OR REPLACE FUNCTION public.create_checkout_order(
  p_request_key uuid,
  p_fingerprint text,
  p_order_number text,
  p_customer jsonb,
  p_address jsonb,
  p_items jsonb,
  p_shipping_charge bigint
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_result jsonb;
  v_order_id uuid;
  v_existing boolean;
  v_subtotal bigint;
  v_shipping integer;
  v_total bigint;
BEGIN
  IF p_shipping_charge IS NULL
     OR p_shipping_charge < 0
     OR p_shipping_charge > 1000000 THEN
    RAISE EXCEPTION 'Invalid shipping charge'
      USING ERRCODE = '22023';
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
  v_existing := COALESCE(
    (v_result ->> 'existing')::boolean,
    false
  );

  IF NOT v_existing THEN
    UPDATE public.orders
    SET shipping = p_shipping_charge::integer,
        total = subtotal + p_shipping_charge
    WHERE id = v_order_id
      AND subtotal + p_shipping_charge <= 11000000;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Order total outside supported range'
        USING ERRCODE = '22023';
    END IF;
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

-- Preserve the existing permissions for the service-role checkout API.
REVOKE ALL ON FUNCTION public.create_checkout_order(
  uuid, text, text, jsonb, jsonb, jsonb, bigint
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.create_checkout_order(
  uuid, text, text, jsonb, jsonb, jsonb, bigint
) TO service_role;

-- Remove the obsolete column after the function no longer uses it.
ALTER TABLE public.orders
  DROP COLUMN IF EXISTS shipping_charge;
