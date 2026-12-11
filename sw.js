const CACHE_NAME='vynotap-shell-v4';
const APP_SHELL=['/','/login.html','/manifest.webmanifest','/vt-brand.css','/vt-theme.js','/vt-theme-toggle.js','/vt-loader.js','/vt-feedback.js','/apps/auth/login.html','/icons/vynotap.svg','/icons/valoratap.svg','/app-lock.js'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE_NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||new URL(event.request.url).origin!==self.location.origin)return;
  event.respondWith(fetch(event.request).then(response=>{
    const copy=response.clone(); caches.open(CACHE_NAME).then(cache=>cache.put(event.request,copy)); return response;
  }).catch(()=>caches.match(event.request).then(cached=>cached||caches.match('/login.html'))));
});