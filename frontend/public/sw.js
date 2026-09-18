/* ViChat PWA Service Worker — NETWORK-ONLY (Live CRM)
   Không cache HTML/JS để luôn nhận dữ liệu realtime mới nhất.
   Hỗ trợ:
   1. Điều kiện PWA Installable
   2. Trang báo mất kết nối khi offline
   3. Web Push Notification chuẩn VAPID (Android & Desktop) */
'use strict';

// ──────────────────────────────────────────────
// 1. Service Worker Lifecycle
// ──────────────────────────────────────────────

self.addEventListener('install', function () {
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  // Dọn sạch mọi cache cũ nếu có
  e.waitUntil((async function () {
    try {
      var keys = await caches.keys();
      await Promise.all(keys.map(function (k) { return caches.delete(k); }));
    } catch (_) { }
    try { await self.clients.claim(); } catch (_) { }
  })());
});

// ──────────────────────────────────────────────
// 2. Fetch Strategy: Network-Only (Live CRM)
// ──────────────────────────────────────────────

var OFFLINE_HTML =
  '<!doctype html><html lang="vi"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width,initial-scale=1">' +
  '<title>Mất kết nối — ViChat</title></head>' +
  '<body style="font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif;background:#0f172a;color:#f8fafc;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;text-align:center;padding:20px">' +
  '<div style="background:#1e293b;padding:32px;border-radius:16px;border:1px solid #334155;max-width:400px;box-shadow:0 10px 25px rgba(0,0,0,0.5)">' +
  '<h2 style="font-size:20px;margin:0 0 8px;color:#60a5fa">Mất kết nối mạng</h2>' +
  '<p style="font-size:14px;color:#94a3b8;line-height:1.5;margin:0 0 24px">Kiểm tra kết nối internet rồi thử lại nhé.</p>' +
  '<button onclick="location.reload()" style="background:#2563eb;color:#fff;border:0;padding:10px 20px;border-radius:8px;font-size:14px;font-weight:600;cursor:pointer">Thử lại</button>' +
  '</div></body></html>';

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).catch(function () {
        return new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      })
    );
  }
});

// ──────────────────────────────────────────────
// 3. Web Push Notification Handler (Standard VAPID)
// ──────────────────────────────────────────────

self.addEventListener('push', function (e) {
  var title = 'ViChat — Tin nhắn mới';
  var body = 'Bạn có tin nhắn mới từ khách hàng';
  var url = '/dashboard/inbox';
  var convId = '';

  if (e.data) {
    try {
      var json = e.data.json();
      if (json.title) title = json.title;
      if (json.body) body = json.body;
      if (json.url) url = json.url;
      if (json.convId) convId = json.convId;
    } catch (_) {
      var text = e.data.text();
      if (text) body = text;
    }
  }

  // Cập nhật huy hiệu số trên icon app nếu thiết bị hỗ trợ
  try {
    if (self.navigator && self.navigator.setAppBadge) {
      self.navigator.setAppBadge(1);
    }
  } catch (_) { }

  e.waitUntil(
    (async function () {
      // Kiểm tra nếu app đang mở foreground → socket notification đã xử lý → skip SW notification để tránh trùng lặp
      try {
        var visibleClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        var anyVisible = visibleClients.some(function (c) { return c.visibilityState === 'visible'; });
        if (anyVisible) {
          // App đang mở → foreground socket + showDesktopNotification đã xử lý
          return;
        }
      } catch (_) {
        // Nếu lỗi khi check clients → vẫn show notification để đảm bảo không bỏ sót
      }

      // App đang ở background hoặc đã đóng → hiển thị push notification
      return self.registration.showNotification(title, {
        body: body,
        tag: convId ? 'conv-' + convId : 'vichat-inbox',
        renotify: true,
        vibrate: [200, 100, 200],
        icon: '/apple-touch-icon.png',
        badge: '/apple-touch-icon.png',
        data: { url: url, convId: convId },
      });
    })()
  );
});

// ──────────────────────────────────────────────
// 4. Notification Click Handler
// ──────────────────────────────────────────────

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var data = e.notification.data || {};
  var targetUrl = data.url || '/dashboard/inbox';

  e.waitUntil((async function () {
    try {
      var allClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (var i = 0; i < allClients.length; i++) {
        var client = allClients[i];
        if (client.url && client.url.indexOf(self.location.origin) === 0) {
          try { await client.focus(); } catch (_) { }
          try {
            client.postMessage({
              type: 'vichat-open-conv',
              url: targetUrl,
              convId: data.convId,
            });
          } catch (_) { }
          return;
        }
      }
    } catch (_) { }

    if (self.clients.openWindow) {
      try { await self.clients.openWindow(targetUrl); } catch (_) { }
    }
  })());
});

// ──────────────────────────────────────────────
// 5. Message Listener from App
// ──────────────────────────────────────────────

self.addEventListener('message', function (event) {
  if (!event.data) return;

  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (event.data.type === 'CLEAR_BADGE') {
    if (self.navigator && typeof self.navigator.clearAppBadge === 'function') {
      self.navigator.clearAppBadge().catch(function () { });
    }
  }
});

// ──────────────────────────────────────────────
// 6. Push Subscription Change Handler (Android Background Kill Recovery)
// ──────────────────────────────────────────────
// Khi Android OS kill browser process hoặc subscription bị thay đổi,
// event này cho phép SW tự động re-subscribe với cùng applicationServerKey.

self.addEventListener('pushsubscriptionchange', function (e) {
  e.waitUntil((async function () {
    try {
      var oldSub = e.oldSubscription;

      // Nếu subscription cũ có applicationServerKey → tự re-subscribe local
      // Khi user mở lại app, usePushNotification hook sẽ tự đồng bộ lên backend
      if (oldSub && oldSub.options && oldSub.options.applicationServerKey) {
        await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: oldSub.options.applicationServerKey,
        });
      }
    } catch (_) {
      // Silent fail — subscription recovery is best-effort
    }
  })());
});

