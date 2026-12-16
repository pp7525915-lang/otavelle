const CACHE_NAME="otavelle-shell-v12";
const CORE_FILES=[
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./assets/icons/otavelle-icon.svg",
  "./assets/icons/otavelle-192.png",
  "./assets/icons/otavelle-512.png",
  "./assets/avatars/default.svg",
  "./assets/avatars/founder.svg",
  "./assets/avatars/luffy.svg",
  "./assets/avatars/zoro.svg",
  "./assets/avatars/gojo.svg",
  "./assets/avatars/yuji.svg",
  "./assets/avatars/sung-jinwoo.svg",
  "./assets/avatars/naruto.svg",
  "./assets/avatars/itachi.svg",
  "./assets/avatars/levi.svg",
  "./assets/avatars/goku.svg",
  "./assets/avatars/conan.svg",
  "./assets/avatars/nami.svg",
  "./assets/avatars/robin.svg",
  "./assets/avatars/nobara.svg",
  "./assets/avatars/maki.svg",
  "./assets/avatars/cha-hae-in.svg",
  "./assets/avatars/hinata.svg",
  "./assets/avatars/nezuko.svg",
  "./assets/avatars/shinobu.svg",
  "./assets/avatars/mikasa.svg",
  "./assets/avatars/anya.svg",
  "./assets/css/styles.css",
  "./assets/js/app.js",
  "./assets/js/auth.js",
  "./assets/js/supabase-config.js",
  "./catalogue/anime.json",
  "./catalogue/movies.json",
  "./catalogue/one-piece-arcs.json",
  "./catalogue/dragon-ball-sagas.json"
];
self.addEventListener("install",event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE_NAME);
    await Promise.allSettled(CORE_FILES.map(path=>cache.add(path)));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate",event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith("otavelle-shell-")&&key!==CACHE_NAME).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch",event=>{
  const request=event.request;
  if(request.method!=="GET")return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;
  if(request.mode==="navigate"){
    event.respondWith((async()=>{
      try{
        const response=await fetch(request);
        const cache=await caches.open(CACHE_NAME);
        cache.put("./index.html",response.clone());
        return response;
      }catch{
        return (await caches.match("./index.html"))||Response.error();
      }
    })());
    return;
  }
  const isCatalogue=url.pathname.includes("/catalogue/");
  if(isCatalogue){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE_NAME);
      try{
        const response=await fetch(request);
        if(response.ok)cache.put(request,response.clone());
        return response;
      }catch{
        return (await cache.match(request,{ignoreSearch:true}))||Response.error();
      }
    })());
    return;
  }
  const isCoreUiAsset=/\\/(assets\\/css\\/styles\\.css|assets\\/js\\/app\\.js)$/.test(url.pathname);
  if(isCoreUiAsset){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE_NAME);
      try{
        const response=await fetch(request,{cache:"no-cache"});
        if(response.ok)await cache.put(request,response.clone());
        return response;
      }catch{
        return (await cache.match(request,{ignoreSearch:true}))||(await caches.match(request,{ignoreSearch:true}))||Response.error();
      }
    })());
    return;
  }
  event.respondWith((async()=>{
    const cached=await caches.match(request,{ignoreSearch:true});
    if(cached)return cached;
    try{
      const response=await fetch(request);
      if(response.ok){const cache=await caches.open(CACHE_NAME);cache.put(request,response.clone());}
      return response;
    }catch{return Response.error();}
  })());
});
