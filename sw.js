const CACHE_NAME = 'unknown-coordinates-v16';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './data/world.json',
  './data/characters.json',
  './data/zones.json',
  './data/schedules.json',
  './data/events.json',
  './data/dungeon.json',
  './js/main.js',
  './js/art/palette.js',
  './js/art/tileset.js',
  './js/art/sprites.js',
  './js/art/portraits.js',
  './js/art/renderer.js',
  './js/sim/state.js',
  './js/sim/memory.js',
  './js/sim/relationships.js',
  './js/sim/economy.js',
  './js/sim/dungeon.js',
  './js/sim/npc_autonomy.js',
  './js/sim/simulation.js',
  './js/sim/settlement.js',
  './js/llm/deepseek.js',
  './js/llm/usage.js',
  './js/llm/prompts.js',
  './js/storage/db.js',
  './js/ui/dialogue.js',
  './js/ui/modals.js',
  './js/ui/mapview.js',
  './js/ui/hud.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Network-first for same-origin static assets (always fresh on GitHub Pages deploys; offline fallback from cache)
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Never intercept external API calls (e.g. DeepSeek)
  if (url.origin !== self.location.origin) {
    return;
  }
  if (event.request.method !== 'GET') {
    return;
  }
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
