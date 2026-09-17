/**
 * ViChat Progressive Web App — Service Worker
 * Network-First Strategy + Web Push Notification Handler (VAPID)
 */

const CACHE_NAME = 'vichat-pwa-v1';
const OFFLINE_URL = '/offline.html';

// Static assets to pre-cache for offline fallback
const PRECACHE_ASSETS = [
  '/',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/images/logo-vichat-Photoroom.png',
];

// ──────────────────────────────────────────────
// 1. Service Worker Lifecycle (Install & Activate)
// ──────────────────────────────────────────────

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch((err) => {
        console.warn('[SW] Pre-caching warning:', err);
      });
    }),
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        }),
      );
    }).then(() => self.clients.claim()),
  );
});

// ──────────────────────────────────────────────
// 2. Fetch Strategy: Network-First (Live CRM)
// ──────────────────────────────────────────────

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Bỏ qua các request không phải GET hoặc là socket.io / SSE / API mutate
  if (request.method !== 'GET') return;
  if (request.url.includes('/socket.io/') || request.url.includes('/api/')) {
    return;
  }

  // Đối với request điều hướng trang (HTML navigation)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Lưu bản sao cache nhẹ
          if (response.status === 200) {
            const responseClone = response.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseClone);
            });
          }
          return response;
        })
        .catch(async () => {
          const cachedResponse = await caches.match(request);
          if (cachedResponse) return cachedResponse;

          // Fallback offline UI
          return new Response(
            `<!DOCTYPE html>
            <html lang="vi">
              <head>
                <meta charset="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <title>Mất kết nối — ViChat</title>
                <style>
                  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #0f172a; color: #f8fafc; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; text-align: center; padding: 20px; }
                  .box { background: #1e293b; padding: 32px; border-radius: 16px; border: 1px solid #334155; max-width: 400px; box-shadow: 0 10px 25px rgba(0,0,0,0.5); }
                  h1 { font-size: 20px; margin-bottom: 8px; color: #60a5fa; }
                  p { font-size: 14px; color: #94a3b8; line-height: 1.5; margin-bottom: 24px; }
                  button { background: #2563eb; color: #fff; border: none; padding: 10px 20px; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; }
                  button:hover { background: #1d4ed8; }
                </style>
              </head>
              <body>
                <div class="box">
                  <div style="font-size: 40px; margin-bottom: 12px;">📡</div>
                  <h1>Đang Ngoại Tuyến</h1>
                  <p>Thiết bị của bạn hiện không có kết nối Internet. Vui lòng kiểm tra lại đường truyền mạng.</p>
                  <button onclick="window.location.reload()">Thử kết nối lại</button>
                </div>
              </body>
            </html>`,
            {
              headers: { 'Content-Type': 'text/html; charset=utf-8' },
            },
          );
        }),
    );
    return;
  }

  // Đối với static assets (images, scripts, styles)
  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => caches.match(request)),
  );
});

// ──────────────────────────────────────────────
// 3. Web Push Notification Handler (VAPID)
// ──────────────────────────────────────────────

self.addEventListener('push', (event) => {
  let data = {
    title: 'ViChat — Tin nhắn mới',
    body: 'Bạn có thông báo mới từ khách hàng',
    url: '/dashboard/inbox',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/icon-192x192.png',
    tag: 'vichat-inbox-message',
  };

  if (event.data) {
    try {
      const json = event.data.json();
      data = { ...data, ...json };
    } catch {
      data.body = event.data.text();
    }
  }

  const notificationOptions = {
    body: data.body,
    icon: data.icon || '/icons/icon-192x192.png',
    badge: data.badge || '/icons/icon-192x192.png',
    vibrate: [200, 100, 200, 100, 200],
    tag: data.tag || (data.convId ? `conv-${data.convId}` : 'vichat-msg'),
    renotify: true,
    requireInteraction: false,
    data: {
      url: data.url || '/dashboard/inbox',
      convId: data.convId,
      timestamp: Date.now(),
    },
    actions: [
      {
        action: 'open_chat',
        title: '💬 Xem tin nhắn',
      },
      {
        action: 'close',
        title: 'Bỏ qua',
      },
    ],
  };

  event.waitUntil(
    Promise.all([
      self.registration.showNotification(data.title, notificationOptions),
      // Cập nhật app badge count trên icon ứng dụng (nếu thiết bị hỗ trợ)
      typeof navigator.setAppBadge === 'function'
        ? navigator.setAppBadge(data.badgeCount || 1).catch(() => {})
        : Promise.resolve(),
    ]),
  );
});

// ──────────────────────────────────────────────
// 4. Notification Click & Action Handler
// ──────────────────────────────────────────────

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'close') {
    return;
  }

  const targetUrl = event.notification.data?.url || '/dashboard/inbox';

  event.waitUntil(
    clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        // Kiểm tra xem đã có tab/app nào đang mở không
        for (const client of clientList) {
          if (client.url.includes('/dashboard') && 'focus' in client) {
            client.focus();
            if ('navigate' in client && targetUrl) {
              return client.navigate(targetUrl);
            }
            return client;
          }
        }
        // Nếu app chưa mở: Mở cửa sổ mới
        if (clients.openWindow) {
          return clients.openWindow(targetUrl);
        }
      })
      .then(() => {
        // Xóa hoặc giảm badge count khi user đã click đọc
        if (typeof navigator.clearAppBadge === 'function') {
          return navigator.clearAppBadge().catch(() => {});
        }
      }),
  );
});

// ──────────────────────────────────────────────
// 5. Message listener from frontend client
// ──────────────────────────────────────────────

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'CLEAR_BADGE') {
    if (typeof navigator.clearAppBadge === 'function') {
      navigator.clearAppBadge().catch(() => {});
    }
  } else if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
