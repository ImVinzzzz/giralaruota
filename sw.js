/* Service worker: permette di giocare offline dopo la prima visita.
   - Codice, stili e dati (html, js, css, json): prima la rete, la copia in cache solo se si è offline
     (così le modifiche al progetto si vedono subito, senza svuotare la cache).
   - Audio, immagini e font (mp3, png, woff2): prima la cache (sono pesanti e non cambiano).
   Se aggiungi o sostituisci un file pesante (audio, immagini, font) senza cambiarne il nome,
   incrementa CACHE_VERSION per forzare il rinnovo della cache. */
const CACHE_VERSION = 'v1';
const CACHE = `gira-la-ruota-${CACHE_VERSION}`;

const CORE = [
  './', 'index.html', 'gira-editor.html', 'style.css', 'fonts.css', 'manifest.json',
  'js/main.js', 'js/game.js', 'js/ui.js', 'js/state.js', 'js/constants.js', 'js/utils.js',
  'js/board-logic.js', 'js/rules.js', 'js/timer.js', 'js/wheel.js', 'js/wheel-math.js',
  'js/audio.js', 'js/storage.js', 'js/fallback.js',
  'fonts/bebas-neue-latin-400-normal.woff2',
  'fonts/oswald-latin-300-normal.woff2', 'fonts/oswald-latin-400-normal.woff2',
  'fonts/oswald-latin-600-normal.woff2', 'fonts/oswald-latin-700-normal.woff2',
  'fontawesome/css/fontawesome.min.css', 'fontawesome/css/solid.min.css',
  'fontawesome/webfonts/fa-solid-900.woff2',
  'icona.png', 'logo_big.png', 'logo_midi.png', 'logo_mini.png', 'logo_micro.png', 'logo_micro_v.png',
  'ok.mp3', 'ko.mp3', 'manche.mp3', 'passa.mp3', 'perde.mp3', 'winner.mp3',
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // un file mancante non deve far fallire l'installazione
    await Promise.all(CORE.map(url => cache.add(url).catch(() => {})));
    try {
      const res = await fetch('datas/index.json', { cache: 'no-cache' });
      if (res.ok) {
        await cache.put('datas/index.json', res.clone());
        const files = await res.json();
        await Promise.all(files.map(f => cache.add('datas/' + encodeURIComponent(f)).catch(() => {})));
      }
    } catch { /* offline durante l'installazione: si riempirà alle visite successive */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const heavy = /\.(mp3|png|woff2)$/i.test(url.pathname);
  event.respondWith(heavy ? cacheFirst(req) : networkFirst(req));
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const index = await cache.match('index.html');
      if (index) return index;
    }
    throw new Error('Offline e file non in cache: ' + req.url);
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req.url);
  if (hit) return rangeResponse(req, hit);
  const res = await fetch(req);
  if (res && res.status === 200) cache.put(req, res.clone());
  return res;
}

/* L'elemento <audio> chiede i file a pezzi (header Range): rispondo con il pezzo richiesto. */
async function rangeResponse(req, res) {
  const range = req.headers.get('range');
  if (!range) return res;
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  if (!m) return res;
  const buf = await res.arrayBuffer();
  const size = buf.byteLength;
  const start = m[1] === '' ? Math.max(0, size - Number(m[2])) : Number(m[1]);
  const end = m[1] === '' || m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
    },
  });
}
