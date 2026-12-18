const C='shabakti-online-3';
const NETWORK_TIMEOUT_MS=8000;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
  e.respondWith((async()=>{
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),NETWORK_TIMEOUT_MS);
    try{
      const res=await fetch(r,{cache:'no-cache',signal:controller.signal});
      if(res.ok){
        const copy=res.clone();
        caches.open(C).then(c=>c.put(r,copy)).catch(()=>{});
      }
      return res;
    }catch(err){
      const cached=await caches.match(r);
      if(cached)return cached;
      return new Response('تعذر تحميل التطبيق. تحقق من اتصال الإنترنت ثم أعد المحاولة.',{
        status:503,
        headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}
      });
    }finally{
      clearTimeout(timeout);
    }
  })());
});
