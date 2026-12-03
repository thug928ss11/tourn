import { proxyToBackend } from '@/lib/backend';

const contributors = ['1573191276273344532', '560773578493132809', '1576417592590209105', '1577965279483531378'];
type Profile = { id: string; name: string; avatar: string };

const profiles = new Map<string, Profile>();
let refreshAfter = 0;
let refreshing: Promise<void> | undefined;

async function refresh(token: string) {
  const results = await Promise.allSettled(contributors.map(async id => {
    const response = await fetch(`https://discord.com/api/v10/users/${id}`, {
      headers: { Authorization: `Bot ${token}` }, cache: 'no-store', signal: AbortSignal.timeout(5500),
    });
    if (!response.ok) throw new Error('Discord unavailable');
    const user = await response.json();
    if (user.id !== id || typeof user.username !== 'string') throw new Error('Invalid Discord user');
    const cdn = 'https://cdn.discordapp.com';
    const defaultIndex = user.discriminator === '0'
      ? Number((BigInt(id) >> BigInt(22)) % BigInt(6))
      : Number(user.discriminator) % 5;
    const avatar = user.avatar
      ? `${cdn}/avatars/${id}/${encodeURIComponent(user.avatar)}.${user.avatar.startsWith('a_') ? 'gif' : 'webp'}?size=128`
      : `${cdn}/embed/avatars/${defaultIndex}.png`;
    profiles.set(id, { id, name: user.global_name || user.username, avatar });
  }));
  refreshAfter = Date.now() + (results.every(result => result.status === 'fulfilled') ? 300000 : 60000);
}

export async function GET(request: Request) {
  const proxied = await proxyToBackend(request);
  if (proxied) return proxied;
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) return Response.json({ error: 'Discord profiles are not configured' }, { status: 503 });
  if (Date.now() >= refreshAfter) {
    refreshing ??= refresh(token).finally(() => { refreshing = undefined; });
    await refreshing;
  }
  return Response.json({ profiles: [...profiles.values()] }, { status: profiles.size ? 200 : 503 });
}
