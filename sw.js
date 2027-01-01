const CACHE_NAME = "coi-pwa-v1";

const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./schedules.html",
  "./amendments.html",
  "./amendments-spine.html",
  "./styles.css?v=3",
  "./home.js",
  "./part-viewer.js",
  "./amendments.js",
  "./amendments-spine.js",
  "./icon.svg",
  "./manifest.webmanifest",
  "./data/parts-manifest.js",
  "./data/parts-01-04a.js",
  "./data/part3-fundamental-rights.js",
  "./data/part-05.js",
  "./data/parts-06-08.js",
  "./data/parts-09-11.js",
  "./data/parts-12-15.js",
  "./data/parts-16-22.js",
  "./data/schedules.js",
  "./data/amendments-timeline.js",
  "./parts/preamble.html",
  "./parts/part-1.html",
  "./parts/part-2.html",
  "./parts/part-3.html",
  "./parts/part-4.html",
  "./parts/part-4a.html",
  "./parts/part-5.html",
  "./parts/part-6.html",
  "./parts/part-7.html",
  "./parts/part-8.html",
  "./parts/part-9.html",
  "./parts/part-9a.html",
  "./parts/part-9b.html",
  "./parts/part-10.html",
  "./parts/part-11.html",
  "./parts/part-12.html",
  "./parts/part-13.html",
  "./parts/part-14.html",
  "./parts/part-14a.html",
  "./parts/part-15.html",
  "./parts/part-16.html",
  "./parts/part-17.html",
  "./parts/part-18.html",
  "./parts/part-19.html",
  "./parts/part-20.html",
  "./parts/part-21.html",
  "./parts/part-22.html"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Network-first with cache fallback so updates arrive when online and everything works offline
  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response && response.status === 200) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true }))
  );
});
