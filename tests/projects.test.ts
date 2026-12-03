import assert from 'node:assert/strict';
import { test } from 'node:test';
import { discordCommunity } from '../lib/discord-projects';

test('Discord preview uses real counts and handles unavailable or malformed responses', async () => {
  const success: typeof fetch = async url => {
    assert.equal(String(url), 'https://discord.com/api/v10/invites/watchme?with_counts=true');
    return Response.json({guild: {name: 'Watchme'}, approximate_member_count: 72, approximate_presence_count: 14});
  };
  assert.deepEqual(await discordCommunity('watchme', success), {invite: 'watchme', name: 'Watchme', members: 72, online: 14, available: true});
  const missing: typeof fetch = async () => new Response('', {status: 404});
  const offline: typeof fetch = async () => {throw new Error('offline');};
  const malformed: typeof fetch = async () => Response.json({approximate_member_count: -1, approximate_presence_count: '100'});
  for (const fetcher of [missing, offline, malformed]) {
    const result = await discordCommunity('ivera', fetcher);
    assert.equal(result.available, false);
    assert.equal(result.members, null);
    assert.equal(result.online, null);
  }
});
