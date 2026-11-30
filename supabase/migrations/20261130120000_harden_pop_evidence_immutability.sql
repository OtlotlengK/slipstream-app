begin;

-- POP submission rows are evidence records. Browser clients must not be able to
-- create, alter, or delete their own scoring/evidence metadata. Trusted Edge
-- Functions and SECURITY DEFINER RPCs continue to write using server privileges.
revoke all on table public.invoice_pop_submissions from public;
revoke all on table public.invoice_pop_submissions from anon;
revoke all on table public.invoice_pop_submissions from authenticated;
grant select on table public.invoice_pop_submissions to authenticated;

-- Remove the exact merchant write policies currently present in production.
drop policy if exists "Merchants can create their invoice POP submissions"
  on public.invoice_pop_submissions;
drop policy if exists "Merchants can update their invoice POP submissions"
  on public.invoice_pop_submissions;

-- Keep the existing merchant-owned SELECT policy in place. Evidence metadata
-- is written by trusted Edge Functions and SECURITY DEFINER RPCs.

-- Preserve original POP objects. New uploads must create new UUID paths; they
-- must never replace or delete an existing evidence object from the client.
drop policy if exists "POP merchants can replace own files" on storage.objects;
drop policy if exists "POP merchants can delete own files" on storage.objects;

commit;
