# خانه امید ایران — OTP Backend (tiny)

Phone OTP verification (via **api.ir**) + saves each signup to a small Postgres database.
National ID, address, and postal code are **stored as-is, not verified**.

## Dev mode
If `APIIR_TOKEN` is not set, OTP runs in **dev mode**: instead of texting the code,
the API returns it in the response so you can test. Add the real token later and it
switches to real SMS automatically — no code change.

## Environment variables (Railway → Variables)
| Variable | What | Needed now? |
|---|---|---|
| `DATABASE_URL` | Postgres connection | Auto-set when you add Postgres on Railway |
| `PORT` | Port | Auto-set by Railway |
| `ADMIN_KEY` | Any long random string — protects the signups list | ✅ Yes |
| `CORS_ORIGINS` | Your website address(es), comma-separated | Later |
| `APIIR_TOKEN` | api.ir Bearer token for real SMS | Later |
| `APIIR_TEMPLATE` | api.ir template id (1 = login code) | Optional |

## After deploying on Railway
1. Add a **Postgres** database to the project (sets `DATABASE_URL` automatically).
2. Set `ADMIN_KEY` in Variables.
3. Run `npm run migrate` once to create the tables.

## Endpoints
- `POST /api/request-otp` `{ phone }` → sends (or dev-returns) a 6-digit code
- `POST /api/verify-otp` `{ phone, code, name, nationalId?, address?, postalCode? }`
  → verifies code, saves the signup
- `GET  /api/admin/signups` (header `x-admin-key`) → list everyone who signed up

## api.ir details (already wired)
Calls `POST https://s.api.ir/api/sw1/SmsOTP` with `Authorization: Bearer <APIIR_TOKEN>`
and body `{ code, mobile, template }`. A send is treated as successful only when the
response has `success: true`.
