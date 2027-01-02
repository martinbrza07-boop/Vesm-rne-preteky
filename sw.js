/* Hranie bez internetu. S internetom sa vždy pýta na najnovšiu verziu, bez neho použije uloženú. */
const SKLAD = 'vesmirne-preteky-28';
const SUBORY = ['./', 'index.html', 'hlas.js', 'hlas-data-19.js', 'three.min.js', 'preteky.js', 'vesmir.js', 'bowling.js', 'golf.js', 'sach.js', 'slova.js', 'pismo.css', 'manifest.webmanifest', 'ikony/ikona-192.png', 'ikony/ikona-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SKLAD).then(c => c.addAll(SUBORY.map(u => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(x => x.startsWith('vesmirne-preteky-') && x !== SKLAD).map(x => caches.delete(x))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  /* Zisťovanie a sťahovanie novej verzie ide vždy priamo na internet */
  if (r.cache === 'no-store' || r.cache === 'reload') return;
  e.respondWith((async () => {
    const sklad = await caches.open(SKLAD);
    const ulozene = await sklad.match(r, { ignoreSearch: true });
    const siet = fetch(r.url, { cache: 'no-cache' }).then(async o => {
      if (o.ok) await sklad.put(r.url.split(/[?#]/)[0], o.clone());
      return o;
    });
    if (!ulozene) return siet;
    /* Pri slabom signáli nečakáme dlhšie ako 4 sekundy */
    e.waitUntil(siet.catch(() => {}));
    return Promise.race([
      siet.then(o => o.ok ? o : ulozene, () => ulozene),
      new Promise(ok => setTimeout(() => ok(ulozene), 4000))
    ]);
  })());
});
