const cacheName='astral-pwa-v1';
const scope=new URL(self.registration.scope);
const canonical=scope.href;
const assets=['manifest.webmanifest','icons/astral-180.png','icons/astral-192.png','icons/astral-512.png','icons/astral-maskable-512.png'].map(p=>new URL(p,scope).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await cache.addAll([canonical,...assets].map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith('astral-pwa-')&&name!==cacheName)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==scope.origin)return;
  if(req.mode==='navigate'&&(url.pathname===scope.pathname||url.pathname===scope.pathname+'index.html')){
    const response=fetch(req,{cache:'no-cache'}).catch(()=>null);
    event.waitUntil(response.then(async res=>{
      if(res?.ok){ const copy=res.clone();const cache=await caches.open(cacheName);await cache.put(canonical,copy); }
    }).catch(()=>{}));
    event.respondWith((async()=>{
      const res=await response;
      if(res?.ok)return res;
      const cache=await caches.open(cacheName);
      return await cache.match(canonical)||res||Response.error();
    })());
  }else if(assets.includes(url.href)){
    event.respondWith((async()=>{
      const cache=await caches.open(cacheName);
      return await cache.match(req)||fetch(req);
    })());
  }
});
