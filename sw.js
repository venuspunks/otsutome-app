/* Cache one complete release. The page manages both generations of audio. */
const CACHE = "otsutome-shell-ver45-fix002";
const BASE = new URL(self.registration.scope);
const INDEX = new URL("index.html", BASE).href;
const CUES = new URL("fix004-cues.js?v=45", BASE).href;
const CUE_INTEGRITY = "sha256-sMbwLyMlkD/jG/Pnotl6P8LTMTX/mlGvV48WcqjnDSI=";
const FILES = [
  "legacy-player.html",
  "manifest.webmanifest",
  "icon.png",
  "icon-512.png",
  "icon.svg",
  "gentle-decoration.svg",
  "gentle-footer.png",
  "gentle-leaves.png"
].map(path => new URL(path, BASE).href);

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const page = await fetch(INDEX, { cache: "reload" });
    if (!page.ok || !(await page.clone().text()).includes('<meta name="otsutome-release" content="ver45-fix002">')) {
      throw new Error("Ver.45 FIX-002 HTML is unavailable");
    }

    const cache = await caches.open(CACHE);
    await cache.addAll([
      new Request(CUES, { cache: "reload", integrity: CUE_INTEGRITY }),
      ...FILES.map(url => new Request(url, { cache: "reload" }))
    ]);
    await cache.put(INDEX, page);
    // Wait for the previous release's clients to close, including playback tabs.
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== BASE.origin || !url.pathname.startsWith(BASE.pathname)) return;

  let key = url.href;
  if (request.mode === "navigate" && (url.pathname === BASE.pathname || url.pathname === new URL(INDEX).pathname)) {
    key = INDEX;
  } else if (key !== CUES && !FILES.includes(key)) {
    return;
  }

  event.respondWith((async () => {
    const cached = await caches.match(key, { cacheName: CACHE });
    return cached || fetch(request);
  })());
});
