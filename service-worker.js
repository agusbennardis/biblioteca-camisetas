const CACHE_NAME = "biblioteca-camisetas-v3";

const APP_FILES = [
  "./", "./index.html", "./pagina1.html", "./pagina2.html", "./pagina3.html",
  "./style.css", "./add.js", "./coleccion.js", "./pwa.js",
  "./supabase.js", "./auth.js", "./cloud.js",
  "./manifest.json", "./icon.svg",
  "./casa.jpg", "./mas.jpg", "./camiseta.jpg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(APP_FILES))
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    caches.match(event.request).then(cached =>
      cached || fetch(event.request).then(response => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        return response;
      }).catch(() => caches.match("./pagina1.html"))
    )
  );
});
