import pg from "pg";
import { readFile } from "node:fs/promises";

if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL to the Railway Postgres reference");
if (!process.env.VIEW_SESSION_SECRET || process.env.VIEW_SESSION_SECRET.length < 32) {
  throw new Error("Set VIEW_SESSION_SECRET to at least 32 random characters");
}
if (!process.env.FRONTEND_ORIGIN || !['https:', 'http:'].includes(new URL(process.env.FRONTEND_ORIGIN).protocol)) {
  throw new Error("Set FRONTEND_ORIGIN to the frontend HTTPS origin");
}
const client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 10000 });
try {
  await client.connect();
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(91837421)");
  await client.query(await readFile(new URL("../db/migrations/001-profile-views.sql", import.meta.url), "utf8"));
  await client.query("COMMIT");
  console.log("Postgres schema ready");
} finally {
  await client.end();
}
