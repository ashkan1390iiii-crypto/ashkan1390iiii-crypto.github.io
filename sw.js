const CACHE='veblixa-performance-v68';
const CORE=[
 '/', '/index.html','/manifest.webmanifest','/icon.jpg','/icon-192.png','/icon-512.png','/veblixa-app-icon.png','/site-mobile-fixes.css','/veblixa-horizontal.webp','/veblixa-monochrome-white.webp','/logo.svg','/404.html','/offline.html',
 '/site-builder.html','/builder.html','/ai-assistant.html','/services.html','/portfolio.html','/pricing.html','/compare.html','/preview.html','/marketplace-upgrade.css','/veblixa-design-system.css','/veblixa-base-ux.css','/marketplace-upgrade.js','/home-core.js','/inner-pages.js','/profile-menu.js','/seo.js',
 '/calculator.html','/extras.html','/articles.html','/consultation.html',
 '/faq.html','/tools.html','/avid.html','/contact.html','/blog.html',
 '/terms.html','/privacy.html'
];
const PRIVATE_PATHS=new Set([
 '/admin.html','/admin-suite.html','/admin-tools.html',
 '/account.html','/auth.html','/order.html','/tracking.html','/tickets.html',
 '/checkout.html','/payment-return.html'
]);
const isPrivatePath=pathname=>PRIVATE_PATHS.has(pathname) ||
 ['/api/','/functions/','/rest/'].some(prefix=>pathname.startsWith(prefix));
const isCacheableAsset=req=>['style','script','image','font'].includes(req.destination) ||
 /\.(?:css|js|mjs|svg|png|jpe?g|webp|avif|ico|woff2?)$/i.test(new URL(req.url).pathname);
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(CORE);await self.skipWaiting()})());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim()})());
});
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin)return;
 if(isPrivatePath(url.pathname)){
  if(req.mode==='navigate')event.respondWith(fetch(req).catch(()=>new Response('برای مشاهده این صفحه به اتصال اینترنت نیاز دارید.',{
   status:503,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}
  })));
  return;
 }
 if(req.mode==='navigate'){
  event.respondWith((async()=>{
   try{
    const response=await fetch(req);
    if(response.ok&&CORE.includes(url.pathname)) {
     const cache=await caches.open(CACHE);await cache.put(url.pathname,response.clone());
    }
    return response;
   }catch(_){
    const cache=await caches.open(CACHE);
    return (await cache.match(url.pathname))||(await cache.match('/offline.html'))||(await cache.match('/404.html'));
   }
  })());
  return;
 }
 if(!isCacheableAsset(req))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE),cached=await cache.match(req);
  const network=fetch(req).then(response=>{if(response.ok)cache.put(req,response.clone());return response}).catch(()=>cached);
  // CSS is network-first so visual-system updates are not trapped behind an old cache entry.
  if(req.destination==='style'||/\.css$/i.test(url.pathname))return network;
  return cached||network;
 })());
});
