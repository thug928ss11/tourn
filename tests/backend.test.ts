import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { createStore } from '../lib/database';
import { proxyToBackend, clientAddress, validOrigin } from '../lib/backend';
import { sign } from '../lib/security';

test('Postgres migrations, unique sessions, concurrent writes and rate windows', async () => {
  const db = new PGlite();
  try {
    const migration = await readFile(new URL('../db/migrations/001-profile-views.sql', import.meta.url), 'utf8');
    await db.exec(migration);
    await db.exec(migration);
    const store = createStore(async (sql, values) => db.query(sql, values));
    assert.equal(await store.recordView('koni', 'first', Date.now()), 1);
    await Promise.all(Array.from({length: 5}, () => store.recordView('koni', 'first', Date.now())));
    assert.equal(await store.recordView('koni', 'second', Date.now()), 2);
    assert.equal(await store.recordView('other', 'first', Date.now()), 1);
    assert.deepEqual((await store.leaderboard()).map(row => [row.profile, Number(row.views)]), [['koni', 2], ['other', 1]]);
    for (let attempt = 0; attempt < 30; attempt++) assert.equal(await store.rateLimit('digest', 100), true);
    assert.equal(await store.rateLimit('digest', 100), false);
    assert.equal(await store.rateLimit('digest', 101), true);
    await store.rateLimit('new-digest', 107);
    assert.equal((await db.query("SELECT * FROM view_rate_limits WHERE key = 'digest'")).rows.length, 0);
  } finally { await db.close(); }
});

test('frontend proxy keeps cookies, signs addresses, validates origins and handles outages', async () => {
  const saved = {...process.env};
  const originalFetch = globalThis.fetch;
  process.env.VIEW_SESSION_SECRET = 'test-only-secret-with-at-least-32-characters';
  process.env.BACKEND_URL = 'https://backend.example';
  process.env.FRONTEND_ORIGIN = 'https://frontend.example';
  try {
    globalThis.fetch = async (input, init) => {
      assert.equal(String(input), 'https://backend.example/api/profiles/koni/view');
      const forwarded = new Request(input, init);
      assert.equal(forwarded.headers.get('cookie'), 'tourn_session=existing');
      assert.equal(validOrigin(forwarded), true);
      assert.equal(await clientAddress(forwarded), '192.0.2.10');
      forwarded.headers.set('x-tourn-client-ip', 'forged');
      forwarded.headers.set('x-forwarded-for', 'spoofed, 192.0.2.30');
      assert.equal(await clientAddress(forwarded), '192.0.2.30');
      return Response.json({views: 1}, {headers: {'Set-Cookie': 'tourn_session=signed; Path=/; HttpOnly; Secure; SameSite=Strict'}});
    };
    const request = new Request('https://frontend.example/api/profiles/koni/view', {
      method: 'POST', headers: {origin: 'https://frontend.example', cookie: 'tourn_session=existing', 'x-forwarded-for': '192.0.2.10', 'x-tourn-client-ip': 'forged'},
    });
    const response = await proxyToBackend(request);
    assert.equal(response?.status, 200);
    assert.equal(response?.headers.get('cache-control'), 'no-store');
    assert.ok(response?.headers.get('set-cookie')?.includes('HttpOnly; Secure; SameSite=Strict'));
    assert.deepEqual(await response?.json(), {views: 1});
    assert.equal(validOrigin(new Request('https://backend.example/api', {headers: {origin: 'https://evil.example'}})), false);
    const stale = String(Date.now() - 60000);
    const expired = new Request('https://backend.example/api', {headers: {
      'x-tourn-client-ip': 'forged', 'x-tourn-timestamp': stale,
      'x-tourn-signature': await sign(`${stale}:GET:/api:forged`),
    }});
    assert.equal(await clientAddress(expired), 'local-preview');
    globalThis.fetch = async () => { throw new Error('offline'); };
    assert.equal((await proxyToBackend(request))?.status, 503);
    delete process.env.BACKEND_URL;
    assert.equal(await proxyToBackend(request), null);
  } finally {
    globalThis.fetch = originalFetch;
    for (const key of ['VIEW_SESSION_SECRET', 'BACKEND_URL', 'FRONTEND_ORIGIN']) {
      if (saved[key] === undefined) delete process.env[key]; else process.env[key] = saved[key];
    }
  }
});
