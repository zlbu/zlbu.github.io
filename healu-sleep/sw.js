/* Healu Sleep service worker — keeps the shell on the device for offline use and
   the played audio warm, while making sure a new build is picked up at once.

   The shell used to be cache-first, which kept phones on an old build for as long
   as the cache lived: the page they opened was the one from days earlier, and a
   fix deployed that afternoon never reached them. The shell is network-first now
   (with the cache as the offline fallback), so the next open after a release runs
   the new code. Audio stays cache-first so loops are instant and work offline. */
const VERSION = "healu-v17";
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
  "support.html",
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

const isShell = (url, req) =>
  req.mode === "navigate" ||
  url.pathname.endsWith("/") ||
  /\.(html|css|js|webmanifest)$/.test(url.pathname);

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

  if (isShell(url, req)) {
    // the app itself: the network wins, the cache answers when there is none
    event.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match(req).then((hit) =>
        hit || (req.mode === "navigate" ? caches.match("index.html") : null)
      ).then((hit) => hit || new Response("", { status: 504 })))
    );
    return;
  }

  // icons, art and the rest: cache first, then the network
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(VERSION).then((cache) => cache.put(req, copy)).catch(() => {});
      }
      return res;
    }))
  );
});
