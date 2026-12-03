import { database } from "@/lib/database";
import { proxyToBackend } from "@/lib/backend";
import { profiles } from "@/lib/deceive-config";
export async function GET(request: Request) {
  const proxied = await proxyToBackend(request);
  if (proxied) return proxied;
  try {
    const rows = await database.leaderboard();
    return Response.json({ profiles: rows.flatMap(row => {
      const profile = profiles.find(p => p.slug === row.profile);
      return profile ? [{ ...profile, views: Number(row.views) }] : [];
    }) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Leaderboard unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
