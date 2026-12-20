const C='shabakti-online-9';
const FAST_MS=2500,SLOW_MS=8000;
let slowUntil=0;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
/* جيب الجديد من النت، ولو النت بطيء استخدم النسخة المحفوظة بسرعة بدل ما التطبيق يستنى */
async function refresh(r,ms){
  const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),ms);
  try{
    const res=await fetch(r,{cache:'no-cache',signal:ctl.signal});
    if(res.ok){const copy=res.clone();caches.open(C).then(c=>c.put(r,copy)).catch(()=>{})}
    return res;
  }finally{clearTimeout(t)}
}
async function handle(e){
  const r=e.request,cached=await caches.match(r),isVer=r.url.includes('version.json');
  if(cached&&!isVer&&Date.now()<slowUntil){e.waitUntil(refresh(r,SLOW_MS).catch(()=>{}));return cached}
  try{return await refresh(r,cached?FAST_MS:SLOW_MS)}
  catch(err){
    if(cached){slowUntil=Date.now()+60000;return cached}
    return new Response('تعذر تحميل التطبيق. تحقق من اتصال الإنترنت ثم أعد المحاولة.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}});
  }
}
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
  e.respondWith(handle(e));
});
