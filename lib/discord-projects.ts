export type ProjectInvite = 'watchme' | 'ivera';

export async function discordCommunity(invite: ProjectInvite, fetcher: typeof fetch = fetch) {
  const fallback = { invite, name: invite, members: null as number | null, online: null as number | null, available: false };
  try {
    const response = await fetcher(`https://discord.com/api/v10/invites/${invite}?with_counts=true`, {
      next: { revalidate: 300 }, signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return fallback;
    const data = await response.json();
    const count = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
    const members = count(data.approximate_member_count);
    const online = count(data.approximate_presence_count);
    return { invite, name: typeof data.guild?.name === 'string' ? data.guild.name : invite,
      members, online, available: members !== null || online !== null };
  } catch { return fallback; }
}
