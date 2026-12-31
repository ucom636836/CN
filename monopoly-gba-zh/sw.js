// GitHub Pages 無法設定標頭，由這裡補上模擬器需要的跨來源隔離標頭。
self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return
 e.respondWith(fetch(e.request).then(r=>{
  if(!r.status||r.type==='opaque')return r
  const h=new Headers(r.headers)
  h.set('Cross-Origin-Opener-Policy','same-origin')
  h.set('Cross-Origin-Embedder-Policy','require-corp')
  h.set('Cross-Origin-Resource-Policy','same-origin')
  return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h})
 }))
})
