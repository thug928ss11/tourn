# Tourn
Tourn waitlist and bio-link profiles. `/koni` retains the animated entry, profile, music, volume controls and social links. Homepage loads without a click gate.

The countdown ends at `2026-12-22T07:55:35Z`; update `lib/tourn-config.ts` and the fallback in `public/tourn.js` together.

## Backend
Cloudflare Worker with D1 (`DB`). Schema is in `db/schema.ts`; generated migrations are applied by Sites when publishing. API: GET `/api/config`, GET `/api/leaderboard`, POST `/api/profiles/koni/view`. Profile views count once per HttpOnly browser session cookie; they are not verified unique people. No IP addresses or emails are stored. The view endpoint only accepts same-origin browser requests. This is a first counter implementation, not a bot-proof analytics system. Cookie clearing or separate browser sessions can add counts.

Profile creation and editing/authentication are not yet implemented. Only the provided Koni profile exists. No sample views are seeded.

## Development
`npm run dev` starts local preview. `npm run db:generate` generates migrations. Build with the Sites build helper; apply migrations to the local D1 database before testing.

## Security
Inline scripts are hash-allowlisted by CSP. Signed session cookies prevent forged session IDs. View writes require same-origin requests and empty bodies, with 30 requests/minute per daily HMAC of the Cloudflare client address. Raw addresses are not stored. Rate-limit digests expire after five minutes of inactivity. Cookies use HttpOnly, Secure and SameSite=Strict. This mitigates casual count manipulation; it does not prove unique humans or replace bot protection.

## Vercel

Vercel uses the Next.js preset, `npm run build`, and `.next` output. Node 22 is pinned.
`npm run dev` and `npm start` run Next.js. Cloudflare/Sites commands remain available as `dev:sites`, `build:sites`, and `start:sites`.

For views and leaderboard, configure these server-only Vercel environment variables:
- `VIEW_SESSION_SECRET`: a random secret of at least 32 characters.
- `CLOUDFLARE_ACCOUNT_ID`: the account owning the D1 database.
- `CLOUDFLARE_D1_DATABASE_ID`: a D1 database with the migrations in `drizzle/` applied.
- `CLOUDFLARE_D1_API_TOKEN`: an API token with D1 read/write permission on that account.

Without database configuration, the pages still load and the analytics endpoints return 503. Existing managed Sites database credentials are not automatically available to Vercel. Use a D1 database you control, or keep the Cloudflare-hosted deployment for analytics. Never put these values in public environment variables or commit them.
