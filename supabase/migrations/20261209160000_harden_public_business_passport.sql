-- Public Business Passport security contract.
-- A valid token verifies the passport record, not an independent merchant identity review.
-- Retire the unused legacy token RPC without changing data.

BEGIN;

CREATE OR REPLACE FUNCTION public.get_public_business_passport_v2(p_public_token text)
RETURNS TABLE(
  business_name text,
  business_phone text,
  business_logo_url text,
  verification_ready boolean,
  receipt_count bigint,
  issued_receipts bigint,
  paid_invoice_count bigint,
  active_since timestamp with time zone,
  trading_name text,
  industry text,
  description text,
  country text,
  province text,
  city text,
  operating_address text,
  website text,
  business_email text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
  v_hash text;
BEGIN
  IF p_public_token IS NULL
     OR length(p_public_token) <> 64
     OR p_public_token !~ '^[a-fA-F0-9]{64}$' THEN
    RETURN;
  END IF;

  v_hash := encode(extensions.digest(p_public_token, 'sha256'), 'hex');

  RETURN QUERY
  SELECT
    m.business_name,
    CASE WHEN bp.profile_visibility = 'public' THEN m.phone ELSE NULL END,
    CASE WHEN bp.profile_visibility = 'public' THEN bp.logo_url ELSE NULL END,
    TRUE,
    (SELECT count(*) FROM public.receipts r
      WHERE r.merchant_id = m.id
        AND r.status IN ('issued', 'cancelled', 'refunded')),
    (SELECT count(*) FROM public.receipts r
      WHERE r.merchant_id = m.id
        AND r.status = 'issued'),
    (SELECT count(*) FROM public.invoices i
      WHERE i.merchant_id = m.id
        AND i.status = 'paid'),
    m.created_at,
    CASE WHEN bp.profile_visibility = 'public' THEN bp.trading_name ELSE NULL END,
    CASE WHEN bp.profile_visibility = 'public' THEN bp.industry ELSE NULL END,
    CASE WHEN bp.profile_visibility = 'public' THEN bp.description ELSE NULL END,
    CASE WHEN bp.profile_visibility = 'public' THEN bp.country ELSE NULL END,
    CASE WHEN bp.profile_visibility = 'public' THEN bp.province ELSE NULL END,
    CASE WHEN bp.profile_visibility = 'public' THEN bp.city ELSE NULL END,
    CASE WHEN bp.profile_visibility = 'public' THEN bp.operating_address ELSE NULL END,
    CASE WHEN bp.profile_visibility = 'public' THEN bp.website ELSE NULL END,
    CASE WHEN bp.profile_visibility = 'public' THEN bp.business_email ELSE NULL END
  FROM public.merchants m
  LEFT JOIN public.business_profiles bp ON bp.merchant_id = m.id
  WHERE m.business_passport_token_hash = v_hash
  LIMIT 1;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.get_public_business_passport_by_token(text) FROM anon, authenticated;

COMMIT;
