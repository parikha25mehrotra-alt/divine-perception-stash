CREATE OR REPLACE FUNCTION public.log_returned_order(
  p_design_id bigint,
  p_product_type text,
  p_size text,
  p_quantity integer,
  p_channel text,
  p_notes text,
  p_external_ref text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  v_design_name text;
  v_order_id uuid;
BEGIN
  IF p_quantity IS NULL OR p_quantity < 1 THEN
    RAISE EXCEPTION 'Quantity must be at least 1';
  END IF;
  IF p_product_type NOT IN ('bra', 'brief') OR COALESCE(p_size, '') = '' THEN
    RAISE EXCEPTION 'Product type and size are required';
  END IF;

  IF p_external_ref IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext(p_external_ref));
    SELECT id INTO v_order_id FROM public.orders WHERE external_ref = p_external_ref LIMIT 1;
    IF v_order_id IS NOT NULL THEN
      PERFORM public.mark_order_returned(v_order_id);
      RETURN v_order_id;
    END IF;
  END IF;

  SELECT name INTO v_design_name FROM public.designs WHERE id = p_design_id;
  IF v_design_name IS NULL THEN
    RAISE EXCEPTION 'Design not found';
  END IF;

  PERFORM public.add_ready_made_stock(p_design_id, p_product_type, p_size, p_quantity);

  INSERT INTO public.orders (
    design_id, design_name, product_type, size, quantity, channel, notes,
    fabric_used, external_ref, status, returned_to_ready_made
  ) VALUES (
    p_design_id, v_design_name, p_product_type, p_size, p_quantity,
    LEFT(COALESCE(p_channel, 'manual'), 100), COALESCE(p_notes, ''), 0,
    p_external_ref, 'returned', true
  ) RETURNING id INTO v_order_id;

  RETURN v_order_id;
END;
$function$;

GRANT EXECUTE ON FUNCTION public.log_returned_order(bigint, text, text, integer, text, text, text) TO anon, authenticated, service_role;