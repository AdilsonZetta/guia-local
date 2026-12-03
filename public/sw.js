/* Uixi service worker.
   The script lives at the app root: /sw.js on uixi.com.br and /guia-local/sw.js on GitHub Pages.
   Scope cannot be wider than that directory, which is also where the built assets are. */
const BASE = new URL('./', self.location).pathname
const CACHE = 'uixi-shell-v2'
const SHELL = [
  `${BASE}index.html`,
  `${BASE}offline.html`,
  `${BASE}manifest.webmanifest`,
  `${BASE}favicon.svg`,
  `${BASE}icons/icon-192.png`,
  `${BASE}icons/icon-512.png`,
  `${BASE}icons/icon-maskable-512.png`,
  `${BASE}icons/apple-touch-icon.png`,
]

self.addEventListener('install', (event) => {
  event.waitUntil(precacheShell())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting()
})

function inApp(pathname) {
  return BASE === '/' || pathname === BASE.slice(0, -1) || pathname.startsWith(BASE)
}

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  if (!inApp(url.pathname)) return

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request))
    return
  }

  if (url.pathname.startsWith(`${BASE}assets/`)) {
    event.respondWith(cacheFirst(request))
  }
})

async function precacheShell() {
  const cache = await caches.open(CACHE)
  await Promise.all(SHELL.map((path) => putFresh(cache, path)))
}

async function putFresh(cache, path) {
  const response = await fetch(path, { cache: 'reload' })
  if (!response.ok) throw new Error(`Shell ausente: ${path}`)
  const headers = new Headers(response.headers)
  headers.delete('set-cookie')
  const stored = new Response(await response.blob(), {
    status: 200,
    statusText: 'OK',
    headers,
  })
  await cache.put(path, stored)
}

async function networkFirstNavigation(request) {
  const cache = await caches.open(CACHE)
  try {
    const response = await fetch(request)
    if (response.ok && response.type === 'basic') {
      await cache.put(request, response.clone())
    }
    return response
  } catch {
    return (
      (await cache.match(request)) ||
      (await cache.match(`${BASE}index.html`)) ||
      (await cache.match(`${BASE}offline.html`)) ||
      Response.error()
    )
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE)
  const cached = await cache.match(request)
  if (cached) return cached
  const response = await fetch(request)
  if (response.ok && response.type === 'basic') {
    await cache.put(request, response.clone())
  }
  return response
}
