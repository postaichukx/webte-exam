// Samostatná vyrovnávacia pamäť pre každý podadresár školského servera.
const prefix = 'iskra:' + self.registration.scope + ':'
const version = prefix + 'v1'
const files = [
  './', './index.html', './manifest.webmanifest',
  './icons/iskra.svg', './icons/192.png', './icons/512.png',
  './css/app.css', './css/board.css',
  './js/app.js', './js/game/game.js', './js/game/gestures.js',
  './js/board/index.js', './js/board/draw.js', './js/board/geometry.js', './js/board/video.js',
  './data/a.json', './data/b.json'
]

self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache =>
    cache.addAll(files.map(file => new Request(file, {cache: 'reload'})))))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== version) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

async function respond(request) {
  const cache = await caches.open(version)
  const cached = await cache.match(request, {ignoreSearch: true})
  if (!cached) return fetch(request)
  if (!new URL(request.url).pathname.endsWith('.json')) return cached
  // Nová úloha pridaná len do JSON musí byť dostupná pri ďalšom otvorení.
  let response
  try {
    response = await fetch(request, {cache: 'no-cache'})
  } catch {
    return cached
  }
  if (response.ok) {
    const data = await response.clone().json().catch(() => null)
    if (Array.isArray(data)) {
      const key = new URL(request.url)
      key.search = ''
      await cache.put(key.href, response.clone()).catch(() => {})
    }
  }
  return response
}

self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method === 'GET' && request.url.startsWith(self.registration.scope)) {
    event.respondWith(respond(request))
  }
})
