import { discordCommunity } from '@/lib/discord-projects';

export async function GET() {
  const projects = await Promise.all([discordCommunity('watchme'), discordCommunity('ivera')]);
  return Response.json({ projects }, { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' } });
}
