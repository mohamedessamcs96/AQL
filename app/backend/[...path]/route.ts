// Passes /backend/* on to the Human Intelligence API (server/), so the browser talks to
// one address and the login cookie belongs to the website.
// It also sends the visitor's IP address, signed with PROXY_SECRET, so the
// API's rate limits count each visitor rather than this server.

const apiUrl = process.env.API_URL ?? 'http://localhost:4000'

// Headers that describe this hop only, and must not be passed along.
const hopHeaders = ['host', 'connection', 'keep-alive', 'transfer-encoding', 'upgrade', 'content-length', 'x-client-ip', 'x-proxy-secret']

async function pass(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params
  const url = new URL(request.url)
  const target = `${apiUrl}/${path.map(encodeURIComponent).join('/')}${url.search}`

  const headers = new Headers(request.headers)
  for (const h of hopHeaders) headers.delete(h)
  // fetch() unpacks compressed answers, so ask for plain ones.
  headers.set('accept-encoding', 'identity')
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || request.headers.get('x-real-ip')
  if (ip && process.env.PROXY_SECRET) {
    headers.set('x-client-ip', ip)
    headers.set('x-proxy-secret', process.env.PROXY_SECRET)
  }

  const hasBody = request.method !== 'GET' && request.method !== 'HEAD'
  let answer: Response
  try {
    answer = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? request.body : undefined,
      // Needed to stream a request body (photo uploads).
      ...(hasBody ? { duplex: 'half' } : {}),
      redirect: 'manual',
      cache: 'no-store',
    } as RequestInit)
  } catch {
    return Response.json({ error: 'The API is not answering. Please try again in a moment.' }, { status: 502 })
  }

  const out = new Headers(answer.headers)
  for (const h of ['content-encoding', 'content-length', 'transfer-encoding', 'connection']) out.delete(h)
  return new Response(answer.body, { status: answer.status, statusText: answer.statusText, headers: out })
}

export const GET = pass
export const POST = pass
export const PUT = pass
export const PATCH = pass
export const DELETE = pass
export const OPTIONS = pass
export const HEAD = pass
