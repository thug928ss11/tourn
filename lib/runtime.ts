// Vercel accesses D1 through its authenticated REST API, never from the browser.
type Row = Record<string, unknown>;
class Statement {
  constructor(private sql: string, private params: unknown[] = []) {}
  bind(...params: unknown[]) { return new Statement(this.sql, params); }
  async all(): Promise<{ results: Row[] }> {
    const { CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_D1_DATABASE_ID: database,
      CLOUDFLARE_D1_API_TOKEN: token } = process.env;
    if (!account || !database || !token) throw new Error("D1 environment variables are not configured");
    const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/d1/database/${encodeURIComponent(database)}/query`, {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ sql: this.sql, params: this.params }),
    });
    if (!response.ok) throw new Error("D1 request failed");
    const body = await response.json() as {success: boolean; result?: {success: boolean; results: Row[]}[]};
    const result = body.result?.[0];
    if (!body.success || !result?.success) throw new Error("D1 query failed");
    return { results: result.results };
  }
  async first() { return (await this.all()).results[0] ?? null; }
  async run() { return this.all(); }
}
export const env = {
  DB: { prepare(sql: string) { return new Statement(sql); } },
  get VIEW_SESSION_SECRET() { return process.env.VIEW_SESSION_SECRET; },
};
