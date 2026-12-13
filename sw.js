// NexLoc & Rancho TC v46 — abre sem internet (cache do app e das bibliotecas)
const CACHE = 'nexloc-app-v46';
const ESSENCIAIS = ['./', './index.html'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ESSENCIAIS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Banco de dados (Supabase): sempre rede, nunca cache
  if (url.hostname.endsWith('supabase.co')) return;
  if (e.request.mode === 'navigate') {
    // Página: tenta rede (pega versão nova), sem internet usa a cópia guardada
    e.respondWith(
      fetch(e.request)
        .then((r) => { const copia = r.clone(); caches.open(CACHE).then((c) => c.put('./index.html', copia)); return r; })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }
  // Bibliotecas/ícones (CDN): cache primeiro, atualiza em segundo plano
  e.respondWith(
    caches.match(e.request).then((guardado) => {
      const rede = fetch(e.request)
        .then((r) => { if (r && (r.ok || r.type === 'opaque')) { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copia)); } return r; })
        .catch(() => guardado);
      return guardado || rede;
    })
  );
});
