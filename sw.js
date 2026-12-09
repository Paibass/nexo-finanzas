const CACHE = 'nexo-v05-1';
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./src/app.js",
  "./src/core/seed.js",
  "./src/core/store.js",
  "./src/core/utils.js",
  "./src/core/view-state.js",
  "./src/domain/accounts.js",
  "./src/domain/transactions.js",
  "./src/domain/forecast.js",
  "./src/domain/schedule.js",
  "./src/domain/statistics.js",
  "./src/ui/accounts.js",
  "./src/ui/components.js",
  "./src/ui/forms.js",
  "./src/ui/home.js",
  "./src/ui/moves.js",
  "./src/ui/plans.js",
  "./src/ui/render.js",
  "./src/ui/settings.js",
  "./styles/base.css",
  "./styles/components.css",
  "./styles/layout.css",
  "./styles/mobile.css",
  "./styles/responsive.css",
  "./styles/tokens.css"
];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS))));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('nexo-v') && k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch', event => {
 if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return;
 event.respondWith(fetch(event.request).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(event.request,copy));}return response;}).catch(()=>caches.match(event.request).then(response=>response||(event.request.mode==='navigate'?caches.match('./index.html'):Response.error()))));
});
