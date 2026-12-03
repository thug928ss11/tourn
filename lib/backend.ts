import { sign, verifySignature } from "./security";

// Requests stay on the frontend origin; cookies never need a cross-site domain.
export async function proxyToBackend(request: Request): Promise<Response | null> {
  if (!process.env.BACKEND_URL) return null;
  try {
    const backend = new URL(process.env.BACKEND_URL);
    const current = new URL(request.url);
    if (!['https:', 'http:'].includes(backend.protocol) || backend.origin === current.origin) {
      throw new Error("Invalid BACKEND_URL");
    }
    const headers = new Headers();
    for (const name of ['origin', 'cookie', 'sec-fetch-site', 'content-type']) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local-preview';
    const timestamp = String(Date.now());
    headers.set('x-tourn-client-ip', ip);
    headers.set('x-tourn-timestamp', timestamp);
    headers.set('x-tourn-signature', await sign(`${timestamp}:${request.method}:${current.pathname}:${ip}`));
    const response = await fetch(new URL(current.pathname + current.search, backend.origin), {
      method: request.method, headers, cache: 'no-store', redirect: 'manual',
      body: undefined,
      signal: AbortSignal.timeout(15000),
    });
    const outgoing = new Headers({ 'Cache-Control': 'no-store' });
    for (const name of ['content-type', 'set-cookie', 'retry-after']) {
      const value = response.headers.get(name);
      if (value) outgoing.set(name, value);
    }
    return new Response(response.body, { status: response.status, headers: outgoing });
  } catch {
    return Response.json({ error: 'Backend unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}

export function validOrigin(request: Request) {
  const url = new URL(request.url);
  url.host = request.headers.get('host') || url.host;
  if (request.headers.get('x-forwarded-proto') === 'https') url.protocol = 'https:';
  const origin = request.headers.get('origin');
  return origin === url.origin || Boolean(process.env.FRONTEND_ORIGIN && origin === new URL(process.env.FRONTEND_ORIGIN).origin);
}

export async function clientAddress(request: Request) {
  const ip = request.headers.get('x-tourn-client-ip');
  const timestamp = request.headers.get('x-tourn-timestamp') || '';
  const signature = request.headers.get('x-tourn-signature') || '';
  if (ip && Math.abs(Date.now() - Number(timestamp)) < 30000 &&
      await verifySignature(`${timestamp}:${request.method}:${new URL(request.url).pathname}:${ip}`, signature)) return ip;
  // Railway's proxy supplies the direct caller's address. Ignore unsigned custom headers.
  return request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'local-preview';
}
