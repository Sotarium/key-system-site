# Payment and license storage setup

The key system now stores checkout orders and issued licenses in Supabase. It does not issue keys from the public key API: a key is created only after the server verifies a paid NOWPayments order. Apply the migration and configure the server-side environment variables before enabling crypto checkout.

## 1. Apply the database migration

In the Supabase project `yftzbdlfbsincnotmsqv`, open the SQL Editor and run [`supabase/migrations/20261223000000_sotarix_key_system.sql`](supabase/migrations/20261223000000_sotarix_key_system.sql). This creates `sotarix_payment_orders` and `sotarix_license_keys`, enforces one license per payment, and enables row-level security without granting public access. The server accesses these tables with the service-role key, which must remain server-side.

## 2. Configure deployment variables

Add these variables in the Vercel project settings for `sotarix.vercel.app` (and in local server environments as needed):

- `SUPABASE_SERVICE_ROLE_KEY`: the Supabase service-role key for the project. This is highly privileged; never expose it through a `NEXT_PUBLIC_` variable or commit it.
- `NOWPAYMENTS_API_KEY`: the NOWPayments API key.
- `NOWPAYMENTS_IPN_SECRET`: the IPN secret configured in NOWPayments, used to authenticate webhook signatures.
- `SUPABASE_URL`: `https://yftzbdlfbsincnotmsqv.supabase.co` (optional because the application has this project URL as its default).
- `NEXT_PUBLIC_SITE_URL`: `https://sotarix.vercel.app`, used to construct the IPN callback URL.

A placeholder-only template is included in `.env.example`. Do not replace its placeholders with real secrets or commit `.env.local`.

## 3. Configure the NOWPayments IPN callback

Set the NOWPayments IPN callback URL to:

`https://sotarix.vercel.app/api/nowpayments/ipn`

Use the same IPN secret in NOWPayments and the `NOWPAYMENTS_IPN_SECRET` deployment setting. The application verifies the signed callback and cross-checks its order ID and fiat amount against the stored order before recording payment or issuing a key.

## 4. Deploy and verify

After the database migration and environment settings are in place, deploy the `main` branch. Test one small payment in a suitable NOWPayments test/live mode and confirm that the payment reaches a paid status, a single license row is created, the checkout displays the key, and `GET /api/key?key=...` reports the plan and expiry. Until the environment values and migration exist in the production project, the API intentionally returns a configuration error rather than creating unreliable keys.
