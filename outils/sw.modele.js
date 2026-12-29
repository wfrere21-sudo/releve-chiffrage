/* Fichier généré par outils/version.mjs : ne pas modifier à la main. Garde l'application en mémoire pour fonctionner sans réseau. */
const F = __FICHIERS__, COEUR = __COEUR__, C = 'rc-fichiers', base = new URL('./', self.location).href, cle = p => `${base}${p}?v=${F[p]}`;
async function garde(c, p) { if (await c.match(cle(p))) return; const r = await fetch(base + p, { cache: 'no-cache' }); if (!r.ok) throw Error(p + ' ' + r.status); await c.put(cle(p), r); }
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(C); await Promise.all(COEUR.map(p => garde(c, p))); if (!self.registration.active) await self.skipWaiting(); })()));
self.addEventListener('activate', e => e.waitUntil((async () => { const c = await caches.open(C), ok = new Set(Object.keys(F).map(cle)); for (const r of await c.keys()) if (!ok.has(r.url)) await c.delete(r); await self.clients.claim(); })()));
self.addEventListener('message', e => {
  if (e.data === 'maj') return void self.skipWaiting();
  if (e.data === 'gros') e.waitUntil((async () => { const c = await caches.open(C), l = Object.keys(F); let n = 0; const dis = () => e.source?.postMessage({ gros: { n, t: l.length } }); for (let i = 0; i < l.length; i += 4) { await Promise.all(l.slice(i, i + 4).map(p => garde(c, p).then(() => n++, () => {}))); if (i % 20 === 0) dis(); } dis(); })());
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || !u.href.startsWith(base)) return; const p = decodeURIComponent(u.href.slice(base.length).split(/[?#]/)[0]) || 'index.html'; if (!(p in F)) return;
  e.respondWith((async () => { const c = await caches.open(C), m = await c.match(cle(p)); if (m) return m; const r = await fetch(e.request); if (r.ok && r.status === 200) c.put(cle(p), r.clone()); return r; })());
});
