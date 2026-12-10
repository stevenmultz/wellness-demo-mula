// ZERA Wellness PWA Service Worker (Light Monochrome App Shell + Safe Chunk Cache + Web Push)
const CACHE_NAME = "zera-wellness-pwa-v73";
const CHUNK_CACHE = "zera-next-chunks-v1";
const MAX_CHUNK_CACHE_ENTRIES = 120;

const STATIC_ASSETS = [
  "/pwa-launch.html",
  "/offline.html",
  "/manifest.json",
  "/manifest.json?v=8",
  "/zera-logo.png?v=6",
  "/zera-logo-dark.png?v=6",
  "/icon-v2-192.png?v=6",
  "/icon-v2-512.png?v=6",
  "/icon-maskable-v2-512.png?v=6",
  "/apple-touch-icon-v2.png?v=6",
  "/splash/splash-1179x2556.png?v=5",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          STATIC_ASSETS.map((asset) =>
            cache.add(new Request(asset, { cache: "reload" })).catch(() => {})
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME && key !== CHUNK_CACHE) {
            return caches.delete(key);
          }
          return Promise.resolve(false);
        })
      );

      try {
        const chunkCache = await caches.open(CHUNK_CACHE);
        const chunkRequests = await chunkCache.keys();
        if (chunkRequests.length > MAX_CHUNK_CACHE_ENTRIES) {
          const excess = chunkRequests.length - MAX_CHUNK_CACHE_ENTRIES;
          await Promise.all(chunkRequests.slice(0, excess).map((req) => chunkCache.delete(req)));
        }
      } catch {
        // Ignore chunk pruning failures
      }

      if (self.registration.navigationPreload) {
        await self.registration.navigationPreload.enable().catch(() => {});
      }

      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET, API routes, service worker script, Next.js Server Actions, and RSC payloads
  if (
    request.method !== "GET" ||
    url.pathname === "/sw.js" ||
    url.pathname.startsWith("/api/") ||
    request.headers.has("next-action") ||
    request.headers.has("rsc") ||
    url.searchParams.has("_rsc")
  ) {
    return;
  }

  // Instant Cache-First for static public PWA launch shell
  if (url.origin === self.location.origin && url.pathname === "/pwa-launch.html") {
    event.respondWith(
      caches.match("/pwa-launch.html").then((cached) => {
        const networkFetch = fetch(request)
          .then((res) => {
            if (res && res.ok && res.status === 200) {
              const copy = res.clone();
              caches
                .open(CACHE_NAME)
                .then((cache) => cache.put("/pwa-launch.html", copy))
                .catch(() => {});
            }
            return res;
          })
          .catch(() => cached || caches.match("/offline.html"));
        return cached || networkFetch;
      })
    );
    return;
  }

  // Clean Network-First + Navigation Preload for HTML page navigations (zero stale HTML caching)
  if (request.mode === "navigate") {
    event.respondWith(
      Promise.resolve(event.preloadResponse)
        .then((preloaded) => preloaded || fetch(request))
        .catch(async () => {
          return (await caches.match("/offline.html")) || Response.error();
        })
    );
    return;
  }

  // Instant Cache-First for splash & icons (background-updated when online)
  if (
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/splash/") ||
      url.pathname === "/icon-v2-192.png" ||
      url.pathname === "/icon-v2-512.png" ||
      url.pathname === "/icon-maskable-v2-512.png" ||
      url.pathname === "/apple-touch-icon-v2.png")
  ) {
    event.respondWith(
      caches
        .match(request)
        .then((exact) => exact || caches.match(request, { ignoreSearch: true }))
        .then((cached) => {
          const networkFetch = fetch(request)
            .then((res) => {
              if (res && res.ok && res.status === 200) {
                const copy = res.clone();
                caches
                  .open(CACHE_NAME)
                  .then((cache) => cache.put(request, copy))
                  .catch(() => {});
              }
              return res;
            })
            .catch(() => cached || Response.error());
          return cached || networkFetch;
        })
    );
    return;
  }

  // Immutable content-hashed Next.js static chunks (preserved in CHUNK_CACHE across deploys)
  if (
    url.origin === self.location.origin &&
    url.pathname.startsWith("/_next/static/")
  ) {
    event.respondWith(
      caches.open(CHUNK_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const networkResponse = await fetch(request);
          if (networkResponse && networkResponse.ok && networkResponse.status === 200) {
            cache.put(request, networkResponse.clone()).catch(() => {});
          }
          return networkResponse;
        } catch {
          return Response.error();
        }
      })
    );
    return;
  }

  // Stale-while-revalidate for other static image/font assets (exclude /uploads/, JS, and CSS)
  if (
    url.origin === self.location.origin &&
    !url.pathname.startsWith("/uploads/") &&
    url.pathname.match(/\.(png|jpg|jpeg|svg|ico|webp|woff2|woff)$/)
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const fetchPromise = fetch(request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.ok && networkResponse.status === 200) {
              const responseToCache = networkResponse.clone();
              caches
                .open(CACHE_NAME)
                .then((cache) => cache.put(request, responseToCache))
                .catch(() => {});
            }
            return networkResponse;
          })
          .catch(() => cached || Response.error());

        return cached || fetchPromise;
      })
    );
  }
});

// Web Push Notification Listener
self.addEventListener("push", (event) => {
  const defaults = {
    title: "ZERA",
    body: "Waktunya melanjutkan rutinitas mindful wellness hari ini.",
    tag: undefined,
    url: "/dashboard",
  };
  let data = { ...defaults };
  try {
    if (event.data) {
      const parsed = event.data.json();
      if (parsed && typeof parsed === "object") {
        data = {
          title: typeof parsed.title === "string" && parsed.title.trim() ? parsed.title : defaults.title,
          body: typeof parsed.body === "string" && parsed.body.trim() ? parsed.body : defaults.body,
          tag: typeof parsed.tag === "string" && parsed.tag.trim() ? parsed.tag : undefined,
          url: typeof parsed.url === "string" && parsed.url.startsWith("/") ? parsed.url : defaults.url,
        };
      }
    }
  } catch {
    if (event.data) {
      data.body = event.data.text() || defaults.body;
    }
  }

  const options = {
    body: data.body,
    icon: "/icon-v2-192.png?v=5",
    badge: "/icon-v2-192.png?v=5",
    tag: data.tag || undefined,
    data: {
      url: data.url || "/dashboard",
    },
    vibrate: [100, 50, 100],
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || "/dashboard";

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(targetUrl) && "focus" in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
