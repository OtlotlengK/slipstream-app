# VynoTap Native Android

This is the native Android client for the existing VynoTap production service.

## One VynoTap, one account, one record set

- The website and Android app use the same production Supabase project.
- A user signs in with the same email/password identity on both clients.
- Both clients use the same Supabase Auth user UUID; that UUID is the merchant ownership key used by the existing RLS policies.
- Invoices, receipts, catalogue items, business profile data, payment records and verification state remain in the same production database and storage.
- Signing into the Android app does not create a second account or copy/import records.
- Website and Android sessions are separate device sessions for the same identity. Signing out of one device does not automatically sign out the other.

## Session behavior

The same Supabase identity is used on the website and Android. Each device keeps its own refreshable session; users sign in with the same credentials, while the database records are shared immediately through the same project. Signing out on one device does not automatically sign out the other.

## Production connection

The app uses the production project configured in `src/lib/supabase.ts`. Override with:
- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Only a Supabase publishable key belongs in the app. Never embed a secret/service-role key, payment provider secret or webhook secret. Database authorization continues to be enforced by the production RLS policies and trusted Edge Functions.

## Native screen map

1. Authentication: existing email/password identity, signup, email verification and recovery.
2. Home: business workspace and quick navigation.
3. Invoices: read existing invoice records; create/update must use the same trusted production workflow as the website.
4. Receipts: read existing receipt records and preserve the existing receipt verification flow.
5. Catalogue: products and services saved to the existing merchant catalogue table.
6. Business Passport: existing merchant/business profile.
7. Account: profile, preferences and sign out.

## Security and payment rules

- Do not duplicate payment, invoice-total, receipt-verification or POP Shield business logic in the mobile client.
- Do not bypass existing Edge Functions or RLS to make a screen work.
- Never treat user-editable metadata as authorization.
- No schema changes or Edge Function deployments are part of this native UI build.
- Do not change the website, production deployment settings, payment configuration or production database while preparing the APK.

## Build

From this directory:
```bash
npm install
npx expo install --check
npm run typecheck
npx expo prebuild --platform android
cd android && ./gradlew assembleDebug
```

The GitHub Actions workflow builds and uploads a debug APK artifact. It does not deploy the website or change production data.
