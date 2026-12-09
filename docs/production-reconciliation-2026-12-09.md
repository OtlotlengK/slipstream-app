# VynoTap production reconciliation manifest

Generated from read-only inspection on 2026-12-09.

## Scope

This branch records production web-platform state for reconciliation. It does not deploy, alter Supabase, change payment workflows, or merge into `main`.

## Sources

- Repository: `OtlotlengK/slipstream-app`
- Repository branch audited: `main`
- Audited main commit: `b7c952ba306f90e3743c2cf175d85fa6bfb0f0a5`
- Supabase project: `pddjualtnhgmplampucn`
- Vercel project: `slipstream-app-jbxe`
- Latest recorded production deployment: `dpl_48Zp75UAjRJi71DubfzE1sWkJfvG`
- Latest production deployment commit: `b7c952ba306f90e3743c2cf175d85fa6bfb0f0a5`

## Edge Function inventory

### Present in repository but not deployed

- `analyze-pop`

### Deployed but absent from repository

- `invoice-pop-view` — deployed version 2; JWT verification enabled; used by web payment review.
- `webhook-retry` — deployed version 8; JWT verification disabled; authenticates the internal service token in the function body.
- `generate-receipt` — deployed version 6; retired endpoint returning HTTP 410.

The active source for `invoice-pop-view` and `webhook-retry` is included in this branch for review. `generate-receipt` is intentionally documented as retired rather than restored as application logic.

## Migration inventory

- Repository migration files: 40
- Production migration history entries: 162
- The repository migration `20261130120000_harden_pop_evidence_immutability.sql` is not present in the recorded production migration history.
- Live POP policies were separately inspected and currently reflect the intended restrictive state.

The migration histories must not be replayed or rewritten automatically. A later approved task should establish a canonical migration-history strategy.

## RPC security inventory

- Public-schema SECURITY DEFINER functions: 71
- Authenticated-callable SECURITY DEFINER functions: 35
- Anonymous-callable SECURITY DEFINER functions: 2
- Anonymous-callable functions:
  - `get_public_business_passport_by_token(text)`
  - `get_public_business_passport_v2(text)`

The authenticated functions require a separate ownership and grant review. The two anonymous functions appear to be intentional public Business Passport lookups.

## Outstanding configuration finding

Supabase reports leaked-password protection as disabled, despite production migration history containing `enable_leaked_password_protection`. This setting must be verified in Auth configuration before any security change is proposed.

## Required follow-up

1. Review the imported active Edge Function source.
2. Decide whether `analyze-pop` is approved for production deployment.
3. Establish a canonical migration reconciliation plan.
4. Verify leaked-password protection in Supabase Auth.
5. Add automated drift checks before merging web feature work.
