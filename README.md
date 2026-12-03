# deceive.wtf

deceive.wtf countdown and Koni bio-link profile. Frontend on Vercel; API and Postgres on Railway.

## Connect Railway to Vercel

1. In Railway, create Postgres and an application service from this repository, branch `main`.
2. In the **application service**, add:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Reference the Postgres service's `DATABASE_URL`, e.g. `${{Postgres.DATABASE_URL}}`. Use the actual service name. |
| `FRONTEND_ORIGIN` | Your full frontend origin, e.g. `https://deceive.wtf`, without a path. |
| `VIEW_SESSION_SECRET` | A random secret of at least 32 characters. Railway only; Vercel does not need this secret. |

Generate the secret with a password manager and save it in Railway's variables, not Git.

3. Deploy the Railway application. `railway.json` sets build, migrations/start, and health check commands. Railway supplies `PORT`. Startup creates tables without deleting existing records. Generate an HTTPS domain for this application in Railway Networking.
4. Vercel needs **no environment variables**. The public Railway application origin is saved in `lib/backend-config.ts` as `https://tourn-production-8aebabb3.up.railway.app`.
5. Redeploy Vercel. Use `npm run build`, Next.js preset, output `.next`. Any old `BACKEND_URL` and `VIEW_SESSION_SECRET` variables can be removed from Vercel.

Railway is detected automatically and handles requests directly. Only Railway receives the database URL and session secret. No Cloudflare variables are used.

## Request flow

The browser calls same-origin `/api/...` on Vercel. Route handlers forward to Railway with the session cookie. Railway reads/writes Postgres; Vercel relays responses and host-only cookies. No browser CORS configuration is needed. Both `https://deceive.wtf` and `https://www.deceive.wtf` are allowed; the previous tourn.lol origins remain allowed during the domain transition; the exact `FRONTEND_ORIGIN` and backend origin are also accepted.

The countdown ends at `2026-12-22T07:55:35Z`. Update `lib/deceive-config.ts` and the fallback in `public/deceive.js` together. APIs: `/api/config`, `/api/leaderboard`, `/api/profiles/koni`, POST `/api/profiles/koni/view`, and `/api/health`.

Signed HttpOnly, Secure, SameSite=Strict cookies count each profile once per session. View requests reject cross-origin writes and nonempty payloads, and are limited to 30/minute per signed browser session. Requests without a valid session share a 30/minute limit for their Railway ingress peer; a proxy can represent multiple new visitors. Rate-limit keys are daily HMACs, and caller-supplied custom IP headers are ignored. Raw addresses are not stored. This counts sessions, not verified unique people. Profile creation/editing are not implemented.

Existing Cloudflare/D1 counts are not copied into Postgres; the new database starts empty.

## Development

Use Node 22. Run `npm install`, then `npm run dev`. For a local backend set `DATABASE_URL` to a test Postgres instance and `VIEW_SESSION_SECRET` in `.env.local`; supply the database variable to `npm run db:migrate` too. A local frontend without `DATABASE_URL` proxies to the configured Railway service; use a test backend and allow its local frontend origin before testing view writes.

`npm test` checks Postgres SQL in an isolated PGlite database and verifies the environment-free frontend proxy and cookie forwarding. `npm run build` checks the production Next.js build. `npm start` runs it; Railway uses `npm run start:railway` to migrate first.

## Domain

Add `deceive.wtf` and `www.deceive.wtf` to the existing Vercel project and apply the DNS records Vercel displays. The code rename does not register a domain or change DNS. Keep the existing Railway application hostname. Existing session cookies and effects preferences retain their internal names to preserve compatibility. The Discord invite stays unchanged because renaming the site does not create a new invite.

## Projects

The default tab is info, followed by projects and leaderboard. Projects contains only two compact Discord artwork widgets; the separate headings, descriptions, and feature lists are removed. Details inside each widget scroll upward automatically and respect the system reduced-motion setting. Guild icons and banner artwork are served locally. `/api/projects` reads the two fixed Discord invites with approximate member/presence counts, cached for five minutes. No bot token is required. Unavailable counts are shown as unavailable rather than seeded numbers.

## Page motion and audio

The page is a fixed full-viewport grid with an independently sized tab stage. Body scrolling is disabled and tabs are centered in the stage, so inactive content cannot increase page height. Element entrances use staggered transforms/opacity. The supplied track is served at `/16-lines.mp3`; playback is attempted at 25% volume, then retried on a user gesture if autoplay is blocked. A fixed speaker button reveals the volume slider on hover, focus, or touch. Volume/mute preferences persist locally. Entrances and the continuously orbiting SVG light around the larger speaker icon respect the OS reduced-motion preference. Old saved effects toggles no longer disable them.

Contributor avatars and display names use the public [Discord Lookup API](https://disc-lookup.vercel.app/docs). The Railway handler caches successful lookups for five minutes. No Discord token is required.
