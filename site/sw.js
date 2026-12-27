/* =====================================================================
   sw.js — service worker du calendrier (GitHub Pages), limité au dossier x/ : il sert les pages des cases premium
   (19 « Christmas Date », 23 « One More Sleep »), dont tous les fichiers sont publiés chiffrés (d/*.bin, AES-256-GCM, clé de
   leur case), et les déchiffre à la volée sur l'appareil.
   - Les clés ne viennent que de la page du calendrier, déjà déverrouillée par le code (objets CryptoKey non exportables,
     jamais en clair) ; elles restent en mémoire : si le navigateur arrête ce service worker, il les redemande à la page.
   - Rien n'est écrit sur le disque : aucun cache, réponses « no-store ».
   - Toute autre adresse passe sans intervention.
   ===================================================================== */
'use strict';
const enc = new TextEncoder(), CLES = new Map();                     // n → { key, map: { chemin: { id, type } } }
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => {
  const d = e.data;
  if (d && d.t === 'cle' && d.key && d.map) { CLES.set(+d.n, { key: d.key, map: d.map }); if (e.ports[0]) e.ports[0].postMessage({ t: 'ok', n: +d.n }); }
  else if (d && d.t === 'oublier') { CLES.clear(); if (e.ports[0]) e.ports[0].postMessage({ t: 'ok' }); }
});
async function demander(n) {                                         // service worker redémarré : la page du calendrier redonne la clé
  const fen = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const c of fen) {
    const r = await new Promise(ok => {
      const ch = new MessageChannel(), t = setTimeout(() => ok(null), 2000);
      ch.port1.onmessage = ev => { clearTimeout(t); ok(ev.data); };
      try { c.postMessage({ t: 'cle?', n }, [ch.port2]); } catch (x) { clearTimeout(t); ok(null); }
    });
    if (r && r.key && r.map) { CLES.set(n, { key: r.key, map: r.map }); return CLES.get(n); }
  }
  return null;
}
const BASE = new URL('x/', self.location).pathname;
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== self.location.origin || !u.pathname.startsWith(BASE) || e.request.method !== 'GET') return;
  const m = /^(\d{1,2})\/(.*)$/.exec(u.pathname.slice(BASE.length)); if (!m) return;
  e.respondWith(servir(+m[1], decodeURIComponent(m[2]) || 'index.html'));
});
async function servir(n, chemin) {
  const non = (s, t) => new Response(t, { status: s, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  try {
    const k = CLES.get(n) || await demander(n); if (!k) return non(403, 'Cette case n’est pas encore ouverte sur cet appareil.');
    const f = k.map[chemin.endsWith('/') ? chemin + 'index.html' : chemin]; if (!f) return non(404, 'Fichier absent.');
    const r = await fetch(new URL('d/' + f.id, self.location)); if (!r.ok) return non(502, 'Fichier indisponible.');
    const b = new Uint8Array(await r.arrayBuffer());
    const clair = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12), additionalData: enc.encode(f.id) }, k.key, b.subarray(12));
    return new Response(clair, { status: 200, headers: { 'Content-Type': f.type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
  } catch (x) { return non(500, 'Déchiffrement impossible.'); }
}
