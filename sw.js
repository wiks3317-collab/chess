var CACHE="chess-v33";
var SHELL=["./","./index.html","./style.css?v=33","./data.js?v=33","./mahjong.js?v=33","./app.js?v=33","./scoreboard.js?v=33","./boot-1.js?v=33","./boot-2.js?v=33","./boot-3.js?v=33","./icon.svg","./icon-192.png","./icon-512.png","./manifest.webmanifest"];
self.addEventListener("install",function(e){e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL);}).then(function(){return self.skipWaiting();}));});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==CACHE;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));});
self.addEventListener("fetch",function(e){if(e.request.method!=="GET")return;var u=new URL(e.request.url);if(u.origin!==self.location.origin)return;
 e.respondWith(fetch(e.request).then(function(r){var c=r.clone();caches.open(CACHE).then(function(cache){cache.put(e.request,c);});return r;}).catch(function(){return caches.match(e.request);}));});
