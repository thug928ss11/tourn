import pg from "pg";

type Query = (sql: string, values?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>;

export function createStore(query: Query) {
  return {
    async leaderboard() {
      return (await query("SELECT profile, COUNT(*) AS views FROM profile_views GROUP BY profile ORDER BY views DESC, profile ASC LIMIT 50")).rows;
    },
    async rateLimit(key: string, minute: number) {
      const result = await query(`INSERT INTO view_rate_limits (key, window_start, attempts)
        VALUES ($1, $2, 1) ON CONFLICT (key) DO UPDATE SET
        attempts = CASE WHEN view_rate_limits.window_start = EXCLUDED.window_start
          THEN view_rate_limits.attempts + 1 ELSE 1 END,
        window_start = EXCLUDED.window_start RETURNING attempts`, [key, minute]);
      await query("DELETE FROM view_rate_limits WHERE window_start < $1", [minute - 5]);
      return Number(result.rows[0].attempts) <= 30;
    },
    async recordView(profile: string, session: string, now: number) {
      await query(`INSERT INTO profile_views (profile, session, created_at) VALUES ($1, $2, $3)
        ON CONFLICT (profile, session) DO NOTHING`, [profile, session, now]);
      const result = await query("SELECT COUNT(*) AS views FROM profile_views WHERE profile = $1", [profile]);
      return Number(result.rows[0].views);
    },
  };
}

let pool: pg.Pool | undefined;
export const database = createStore(async (sql, values) => {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  if (!pool) {
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5,
      connectionTimeoutMillis: 5000, idleTimeoutMillis: 30000, statement_timeout: 10000 });
    pool.on("error", () => console.error("Postgres connection failed"));
  }
  return pool.query(sql, values);
});
