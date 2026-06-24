# خانه امید ایران — Backend API

This is the engine behind the website. It handles accounts (phone OTP login),
profiles, course registrations, and contact messages. It runs on Railway with a
Postgres database.

## What's inside
- `src/server.js` — the main app
- `src/routes/` — the API endpoints (auth, profile, forms, admin)
- `src/db/` — database schema + migration
- `src/lib/` — SMS (Kavenegar), JWT auth, phone helpers

## Dev mode (no Iranian services needed yet)
If no SMS key is set, OTP runs in **dev mode**: instead of texting the code,
the API returns it in the response so you can test the whole flow. Add the real
Kavenegar key later and it switches to real SMS automatically — no code change.

## Environment variables (set these in Railway → Variables)
| Variable | What it is | Needed now? |
|---|---|---|
| `DATABASE_URL` | Postgres connection | Auto-set by Railway when you add Postgres |
| `PORT` | Port to run on | Auto-set by Railway |
| `JWT_SECRET` | Random secret for login tokens | ✅ Yes |
| `ADMIN_KEY` | Random secret to view submissions | ✅ Yes |
| `CORS_ORIGINS` | Your website address(es) | Later (when site is online) |
| `KAVENEGAR_API_KEY` | SMS provider key | Later (real OTP) |
| `KAVENEGAR_OTP_TEMPLATE` | SMS verify template name | Later (optional) |

## First-time setup on Railway
1. Deploy this repo from GitHub.
2. Add a **Postgres** database in the same project (Railway links `DATABASE_URL` automatically).
3. Set `JWT_SECRET` and `ADMIN_KEY` in Variables (any long random strings).
4. Run the database setup once: in Railway, open the service shell and run `npm run migrate`
   (or it can be run as a one-off command — see deploy guide).

## API endpoints
- `POST /api/auth/request-otp` `{ phone }` → sends (or dev-returns) a code
- `POST /api/auth/verify-otp` `{ phone, code }` → returns a login token
- `GET  /api/profile` (auth) → current account
- `PUT  /api/profile` (auth) → save profile (elder, emergencies, melli, address)
- `POST /api/registrations` `{ registrantName, phone, roomType, ... }`
- `POST /api/messages` `{ name, body, ... }`
- `GET  /api/admin/registrations` (header `x-admin-key`) → list registrations
- `GET  /api/admin/messages` (header `x-admin-key`) → list messages
- `GET  /api/admin/accounts` (header `x-admin-key`) → list accounts

## Verification hooks (for later)
`melli_verified` and `address_verified` stay `false` until an Iranian identity/
postal verification service confirms them. The fields are stored now; plug the
verification call into `src/routes/profile.js` when you have API access.
