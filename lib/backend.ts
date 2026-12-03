import { backendOrigin, frontendOrigins } from './backend-config';

// Requests stay on the frontend origin; cookies never need a cross-site domain.
export async function proxyToBackend(request: Request, destination = backendOrigin): Promise<Response | null> {
  // Railway handles APIs itself; Vercel only relays requests and cookies.
  if (process.env.RAILWAY_SERVICE_ID || process.env.DATABASE_URL) return null;
  try {
    const backend = new URL(destination);
    const current = new URL(request.url);
    if (backend.origin === current.origin || backend.host === request.headers.get('host')) return null;
    if (!['https:', 'http:'].includes(backend.protocol)) throw new Error('Invalid backend address');
    const headers = new Headers();
    for (const name of ['origin', 'cookie', 'sec-fetch-site', 'content-type']) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }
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
  return origin === url.origin || Boolean(origin && frontendOrigins.includes(origin)) ||
    Boolean(process.env.FRONTEND_ORIGIN && origin === new URL(process.env.FRONTEND_ORIGIN).origin);
}

export async function clientAddress(request: Request) {
  // Trust the ingress peer, never arbitrary browser-supplied client-IP headers.
  return request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'local-preview';
}
