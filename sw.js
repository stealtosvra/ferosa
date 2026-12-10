/* Ferosa photo saver (service worker). Put this file next to ferosa-catalog.html on your website.
   - The first time a visitor sees a product photo it loads from the source (BeadSmith or your images folder)
     and a copy is saved in that visitor's browser.
   - After that the saved copy is shown straight away, with no download.
   - Once a saved copy is a week old, it is quietly checked again in the background and replaced if it changed.
   - Only the most recent photos are kept (MAX), so visitors' phones don't fill up. */
const CACHE = 'ferosa-photos-v1', META = 'ferosa-photos-meta-v1', MAX = 400, RECHECK = 7 * 24 * 3600 * 1000;
const isPhoto = u => /(^|\.)beadsmith\.com$/i.test(u.hostname) || (u.origin === self.location.origin && /\/images\//.test(u.pathname));

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('ferosa-photos') && k !== CACHE && k !== META) await caches.delete(k);
  await self.clients.claim();
})()));

async function savedTimes() { const m = await (await caches.open(META)).match('times'); return m ? m.json() : {}; }
async function storeTimes(t) { await (await caches.open(META)).put('times', new Response(JSON.stringify(t))); }

async function saveCopy(req) {
  const res = await fetch(req);
  if (!(res.ok || res.type === 'opaque')) return res;
  const c = await caches.open(CACHE); await c.put(req, res.clone());
  const t = await savedTimes(); t[req.url] = Date.now();
  const keys = await c.keys();
  if (keys.length > MAX) {                       // forget the oldest saved photos
    const old = keys.map(k => [k, t[k.url] || 0]).sort((a, b) => a[1] - b[1]).slice(0, keys.length - MAX);
    for (const [k] of old) { await c.delete(k); delete t[k.url]; }
  }
  await storeTimes(t);
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET' || req.destination !== 'image') return;
  let u; try { u = new URL(req.url); } catch (_) { return; }
  if (!isPhoto(u)) return;
  e.respondWith((async () => {
    const hit = await (await caches.open(CACHE)).match(req);
    if (!hit) return saveCopy(req).catch(() => Response.error());        // not saved yet: load it, then save it
    const t = await savedTimes();
    if (Date.now() - (t[req.url] || 0) > RECHECK) e.waitUntil(saveCopy(req).catch(() => {}));   // old copy: re-check in the background
    return hit;                                                         // saved copy: show it at once
  })());
});
