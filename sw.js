// Service Worker do Rota Sustentável RMR
// Aumente a VERSAO a cada publicação para os usuários receberem os arquivos novos.
const VERSAO = 'rota-rmr-v1';
const SUPABASE_CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4';
const ARQUIVOS = [
  './', 'index.html', 'style.css', 'config.js', 'app.js', 'auth.js', 'pwa.js',
  'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSAO);
    await cache.addAll(ARQUIVOS);
    // A biblioteca do Supabase vem de CDN: se falhar, o app continua funcionando sem login.
    try { await cache.add(SUPABASE_CDN); } catch (_) {}
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSAO) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Autenticação e banco de dados (Supabase) sempre vão para a rede: exigem internet.
  if (url.hostname.endsWith('.supabase.co')) return;

  // Só tratamos arquivos do próprio app e a biblioteca do Supabase no CDN.
  const proprio = url.origin === self.location.origin;
  const cdn = req.url.startsWith(SUPABASE_CDN);
  if (!proprio && !cdn) return;

  // Cache primeiro; em segundo plano busca a versão nova (stale-while-revalidate).
  e.respondWith((async () => {
    const cache = await caches.open(VERSAO);
    const guardado = await cache.match(req, { ignoreSearch: true });
    const rede = fetch(req).then(resp => {
      if (resp && resp.ok) cache.put(req, resp.clone());
      return resp;
    }).catch(() => null);
    if (guardado) { e.waitUntil(rede); return guardado; }
    const resp = await rede;
    if (resp) return resp;
    // Sem rede e sem cache: para navegação, devolve a página inicial.
    if (req.mode === 'navigate') return (await cache.match('index.html')) || Response.error();
    return Response.error();
  })());
});
