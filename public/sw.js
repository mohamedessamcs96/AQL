// Human Intelligence service worker: pages come from the network first, and the
// last copy is used when the phone is offline.
const CACHE = 'hi-v7'
const OFFLINE = '/offline.html'

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll([OFFLINE, '/icons/icon-192.png', '/brand/concepts/03-two-minds.svg'])).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== location.origin) return
  if (['/admin', '/api', '/backend', '/uploads'].some((p) => url.pathname.startsWith(p))) return
  // Pages with private details are never kept on the device.
  const isPrivate = url.pathname.startsWith('/account') || url.pathname.startsWith('/onboarding')

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && !isPrivate && (req.mode === 'navigate' || url.pathname.startsWith('/_next/static') || url.pathname.startsWith('/icons'))) {
          const copy = res.clone()
          caches.open(CACHE).then((c) => c.put(req, copy))
        }
        return res
      })
      .catch(async () => {
        const hit = await caches.match(req)
        if (hit) return hit
        if (req.mode === 'navigate') return caches.match(OFFLINE)
        return Response.error()
      }),
  )
})
