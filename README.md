# Tourn

Tourn countdown and Koni bio-link profile. Frontend on Vercel; API and Postgres on Railway.

## Connect Railway to Vercel

1. In Railway, create Postgres and an application service from this repository, branch `main`.
2. In the **application service**, add:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Reference the Postgres service's `DATABASE_URL`, e.g. `${{Postgres.DATABASE_URL}}`. Use the actual service name. |
| `FRONTEND_ORIGIN` | Your full frontend origin, e.g. `https://tourn.lol`, without a path. |
| `VIEW_SESSION_SECRET` | A random secret of at least 32 characters. Use exactly the same secret in Vercel. |

Generate the secret with a password manager and paste it into each platform's secret variables, not Git.

3. Deploy the Railway application. `railway.json` sets build, migrations/start, and health check commands. Railway supplies `PORT`. Startup creates tables without deleting existing records. Generate an HTTPS domain for this application in Railway Networking.
4. In **Vercel**, add:

| Variable | Value |
| --- | --- |
| `BACKEND_URL` | The Railway application HTTPS origin, e.g. `https://your-backend.up.railway.app`, not the Postgres address. |
| `VIEW_SESSION_SECRET` | Exactly the same secret as Railway. |

5. Redeploy Vercel after setting variables. Use `npm run build`, Next.js preset, output `.next`.

Leave `BACKEND_URL` unset on Railway so it handles requests itself. Only Railway receives `DATABASE_URL`; Postgres stays on the private network. No Cloudflare variables are used.

## Request flow

The browser calls same-origin `/api/...` on Vercel. Route handlers forward to Railway with the session cookie and a signed client address. Railway reads/writes Postgres; Vercel relays responses and host-only cookies. No browser CORS configuration is needed. Only the exact `FRONTEND_ORIGIN` and backend origin may record views.

The countdown ends at `2026-12-22T07:55:35Z`. Update `lib/tourn-config.ts` and the fallback in `public/tourn.js` together. APIs: `/api/config`, `/api/leaderboard`, `/api/profiles/koni`, POST `/api/profiles/koni/view`, and `/api/health`.

Signed HttpOnly, Secure, SameSite=Strict cookies count each profile once per session. View requests reject cross-origin writes and nonempty payloads, and are limited to 30/minute per daily HMAC of the client address. Raw addresses are not stored. This counts sessions, not verified unique people. Profile creation/editing are not implemented.

Existing Cloudflare/D1 counts are not copied into Postgres; the new database starts empty.

## Development

Use Node 22. Run `npm install`, then `npm run dev`. For a local backend set `DATABASE_URL` to a test Postgres instance and `VIEW_SESSION_SECRET` in `.env.local`; supply the database variable to `npm run db:migrate` too. For a local frontend using Railway, set `BACKEND_URL` and the shared secret, and configure the test backend to allow its local frontend origin.

`npm test` checks Postgres SQL in an isolated PGlite database and verifies the proxy, signatures, and cookies. `npm run build` checks the production Next.js build. `npm start` runs it; Railway uses `npm run start:railway` to migrate first.
