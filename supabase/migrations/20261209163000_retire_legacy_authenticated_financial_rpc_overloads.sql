-- Retire legacy authenticated financial RPC overloads.
-- The web client uses the validation-complete signatures only.
-- This changes execution grants only; it does not change data or function bodies.

BEGIN;

REVOKE EXECUTE ON FUNCTION public.issue_receipt(text,text,text,text,numeric,text,text,text) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.issue_receipt(text,text,text,text,numeric,text,text,text,text) FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.create_invoice(text,text,text,date,date,jsonb,numeric,numeric,numeric,text,text) FROM authenticated;

COMMIT;
