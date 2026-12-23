# Payment, license, and Lockr setup

Paid keys continue to use the existing NOWPayments flow. Free keys use a separate Lockr task: the server creates a temporary B.Y.P.A.S.S link, checks the short-lived return report, and issues a 24-hour Free license only when the returned task ID matches and the detection report is empty. The public `/api/key` endpoint still does not issue keys.

## 1. Apply the Supabase migrations

In the Supabase project `yftzbdlfbsincnotmsqv`, open SQL Editor and run these files in order:

1. [`supabase/migrations/20261223000000_sotarix_key_system.sql`](supabase/migrations/20261223000000_sotarix_key_system.sql)
2. [`supabase/migrations/20261223000001_sotarix_lockr_unlocks.sql`](supabase/migrations/20261223000001_sotarix_lockr_unlocks.sql)

The second migration adds Lockr attempt storage and permits a license to reference either a verified NOWPayments order or one verified Lockr attempt. The tables remain unavailable to anonymous/authenticated clients; the app uses the Supabase service-role key only on the server.

## 2. Configure deployment variables

Set these in Vercel Project Settings → Environment Variables for `sotarix.vercel.app` (and in local server environments as needed):

- `SUPABASE_SERVICE_ROLE_KEY`: the service-role key for the Supabase project. Highly privileged; server-side only.
- `NOWPAYMENTS_API_KEY`: the existing NOWPayments API key.
- `NOWPAYMENTS_IPN_SECRET`: the existing NOWPayments IPN signature secret.
- `BYPASS_API_KEY`: the separate B.Y.P.A.S.S API key used in the `c-api-key` request header.
- `LOCKR_API_KEY`: the Lockr provider API key used as `monetization.provider_key`.
- `SUPABASE_URL`: `https://yftzbdlfbsincnotmsqv.supabase.co` (optional; this is the app's default).
- `NEXT_PUBLIC_SITE_URL`: `https://sotarix.vercel.app`; this is the trusted callback base URL.

`BYPASS_API_KEY` and `LOCKR_API_KEY` are distinct credentials. Keep both server-side; never prefix them with `NEXT_PUBLIC_`, put real values in `.env.example`, or commit `.env.local`. Add the two actual values in Vercel and local secret storage privately. API-created B.Y.P.A.S.S links expire after 30 minutes, so the app generates a fresh link for each attempt.

The integration uses the current B.Y.P.A.S.S v3 link-creation endpoint with provider `lockr` (Lockr's official site is [lockr.so](https://lockr.so)). The v3 API currently has no Lockr `tasks` setting, so a requested `MaxTasks: 1` value cannot be enforced through this API. The free-key page itself presents one Lockr card.

## 3. Return verification behavior

The generated destination points to `/api/lockr/return` with an unguessable attempt state. The link uses `on_detection: "report"`, so B.Y.P.A.S.S appends `RS_EvaluationDT` on return. The server immediately calls its `ManualReport` endpoint (the report endpoint remains v2), requires a valid token and matching `TaskID`, and issues the Free key only for an empty `FinalReport`. The report token is valid for 30 seconds; do not route it through an intermediate redirect before this endpoint.

The supplied profile asks for an invisible gateway and CAPTCHA at the same time. B.Y.P.A.S.S v3 documents CAPTCHA as inapplicable when `gateway.rs_invisible` is true, so the invisibility choice takes precedence and the CAPTCHA will not be shown. Set `rs_invisible` to `false` in `src/app/api/lockr/start/route.js` if you prefer an actual CAPTCHA gateway. Lockr also does not support a configurable task count through v3.

## 4. Configure the NOWPayments IPN callback

Keep the NOWPayments IPN callback URL set to:

`https://sotarix.vercel.app/api/nowpayments/ipn`

The existing payment route verifies the signed callback and cross-checks the order before issuing a paid key; the Lockr changes do not modify it.

## 5. Deploy and verify

After both migrations and server environment variables are in place, deploy `main`. Test the free-key flow by generating a Lockr link, completing its task, returning to the site, confirming a single 24-hour Free key appears, and checking it with `GET /api/key?key=...`. Also test a return with a detection report and confirm no key is issued. Separately test NOWPayments to ensure paid keys still issue as before.
