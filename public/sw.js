/* CoinDrop Wallet's service worker: deposit alerts, and a page to show offline.
 *
 * It caches nothing else on purpose. Balances, quotes and the app's own code
 * always come from the network, so nobody acts on old numbers or old code. */

const CACHE = "coindrop-offline-v1"; // bump when offline.html changes
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" })))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) if (key !== CACHE) await caches.delete(key);
      // Lets the browser start loading a page before this worker has woken up.
      await self.registration.navigationPreload?.enable();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;
  // The stream overlay is transparent; an offline page would cover the stream.
  if (new URL(event.request.url).pathname.startsWith("/overlay/live")) return;
  event.respondWith(
    (async () => {
      try {
        return (await event.preloadResponse) || (await fetch(event.request));
      } catch {
        return (await caches.match(OFFLINE_URL)) || Response.error();
      }
    })(),
  );
});

self.addEventListener("push", (event) => {
  let message = {};
  try {
    message = event.data?.json() ?? {};
  } catch {
    /* unreadable: still has to show something, or the browser revokes push */
  }
  event.waitUntil(
    self.registration.showNotification(message.title || "CoinDrop Wallet", {
      body: message.body || "Something changed in your wallet.",
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      tag: message.tag,
      data: { url: message.url || "/wallet" },
    }),
  );
});

// Pages it's safe to leave: anywhere else, someone may be halfway through a
// send, withdrawal or swap, so tapping an alert only brings the app forward.
const CAN_LEAVE = ["/wallet", "/wallet/history"];

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/wallet", self.location.origin);
  event.waitUntil(
    (async () => {
      const windows = (await self.clients.matchAll({ type: "window", includeUncontrolled: true })).filter(
        (w) => new URL(w.url).pathname.startsWith("/wallet"),
      );
      const open = windows.find((w) => w.visibilityState === "visible") ?? windows[0];
      if (!open) return self.clients.openWindow(url.href);
      const focused = await open.focus();
      const at = new URL(focused.url).pathname.replace(/\/$/, "");
      if (CAN_LEAVE.includes(at) && at !== url.pathname) {
        await focused.navigate(url.href).catch(() => {});
      }
    })(),
  );
});
