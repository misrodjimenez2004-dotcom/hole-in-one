const cacheName = "grandma-" + self.registration.scope + "-v1";
const assets = [
  "./",
  "index.html",
  "game.css",
  "game.js",
  "model.js",
  "audio.js",
  "course.js",
  "pixel.ttf",
  "manifest.webmanifest",
  "icon192.png",
  "icon512.png",
];
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(cacheName)
      .then((c) => c.addAll(assets))
      .then(() => self.skipWaiting()),
  );
self.onactivate = (e) => e.waitUntil(self.clients.claim());
self.onfetch = (e) => {
  if (
    !assets.some(
      (a) => new URL(a, self.registration.scope).href === e.request.url,
    )
  )
    return;
  e.respondWith(
    (async () => {
      let c = await caches.open(cacheName);
      try {
        let response = await fetch(e.request, { cache: "no-cache" });
        if (response.ok) await c.put(e.request, response.clone());
        return response;
      } catch {
        return c.match(e.request);
      }
    })(),
  );
};
