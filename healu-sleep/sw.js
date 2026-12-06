/* Healu Sleep service worker — keeps the shell and played audio on the device. */
const VERSION = "healu-v11";
const SHELL = [
  "./",
  "index.html",
  "styles.css",
  "app.js",
  "meta.js",
  "net.js",
  "shop.js",
  "admin.js",
  "avatar.js",
  "avatarPreview.js",
  "npc.js",
  "points.js",
  "props.js",
  "spaces.js",
  "space3d.js",
  "landmarks.js",
  "sleepspots.js",
  "vendor/three.module.min.js",
  "manifest.webmanifest",
  "privacy.html",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-512.png",
  "icons/favicon.png",
  "icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  const isAudio = /\/audio\/.+\.(ogg|mp3)$/.test(url.pathname);
  if (isAudio) {
    // audio: cache first so loops are instant and work offline
    event.respondWith(
      caches.open(VERSION).then(async (cache) => {
        const hit = await cache.match(req);
        if (hit) return hit;
        try {
          const res = await fetch(req);
          if (res.ok) cache.put(req, res.clone());
          return res;
        } catch (e) {
          return new Response("", { status: 504 });
        }
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok && (url.pathname.endsWith(".html") || url.pathname.endsWith(".css") ||
                     url.pathname.endsWith(".js") || url.pathname.endsWith(".png") ||
                     url.pathname.endsWith(".webmanifest"))) {
        const copy = res.clone();
        caches.open(VERSION).then((cache) => cache.put(req, copy));
      }
      return res;
    }).catch(() => caches.match("index.html")))
  );
});
