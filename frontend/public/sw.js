/* ViChat PWA Service Worker — NETWORK-ONLY.
   CRM cần dữ liệu LIVE nên KHÔNG cache trang/asset (tránh hiện dữ liệu hoặc JS/CSS cũ sau khi deploy).
   Chỉ làm 3 việc:
   (1) đủ điều kiện để "cài lên màn hình chính" (có fetch handler),
   (2) khi mất mạng lúc mở trang → hiện trang offline gọn thay vì lỗi trắng của trình duyệt,
   (3) Web Push — hiện thông báo tin nhắn mới kể cả khi app ĐÓNG. */
'use strict';

// ──────────────────────────────────────────────
// 1. Service Worker Lifecycle
// ──────────────────────────────────────────────

self.addEventListener('install', function () { self.skipWaiting(); });

self.addEventListener('activate', function (e) {
  // Khi SW mới kích hoạt: DỌN SẠCH mọi cache cũ (bản SW trước từng cache trang/asset).
  // SW này network-only nên không cần giữ cache nào.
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
  '<p style="font-size:14px;color:#94a3b8;line-height:1.5;margin:0 0 24px">Kiểm tra internet rồi thử lại nhé.</p>' +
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
  // Mọi request khác: KHÔNG can thiệp → luôn lấy từ server (không cache → không lỗi bản cũ).
});

// ──────────────────────────────────────────────
// 3. Web Push Notification Handler (VAPID)
//    Hỗ trợ CẢ payloadless (iOS) và payload (test push).
// ──────────────────────────────────────────────

// Lưu endpoint token cho SW dùng fetch unread-summary (được set bởi frontend qua postMessage)
var _pushEndpoint = '';
var _pushToken = '';

self.addEventListener('push', function (e) {
  e.waitUntil((async function () {
    var title, body, url = '/dashboard/inbox', convId = '';

    // CÓ PAYLOAD → test push hoặc backend gửi nội dung trực tiếp
    if (e.data) {
      try {
        var json = e.data.json();
        title = json.title || 'ViChat — Tin nhắn mới';
        body = json.body || 'Bạn có thông báo mới';
        url = json.url || '/dashboard/inbox';
        convId = json.convId || '';
      } catch (_) {
        title = 'ViChat — Tin nhắn mới';
        body = e.data.text() || 'Bạn có thông báo mới';
      }
    } else {
      // PAYLOADLESS PUSH → fetch unread-summary từ server để hiện nội dung thật
      title = 'ViChat — Tin nhắn mới';
      body = 'Bạn có tin nhắn mới từ khách hàng';

      // Lấy endpoint từ subscription hiện tại
      var endpoint = _pushEndpoint;

      if (!endpoint) {
        try {
          var reg = self.registration;
          var sub = await reg.pushManager.getSubscription();
          if (sub) endpoint = sub.endpoint;
        } catch (_) { }
      }

      if (endpoint) {
        try {
          var apiUrl = self.location.origin + '/api/v1/push/unread-summary'
            + '?endpoint=' + encodeURIComponent(endpoint)
            + (_pushToken ? '&token=' + encodeURIComponent(_pushToken) : '');
          var r = await fetch(apiUrl, { cache: 'no-store' });
          if (r && r.ok) {
            var j = await r.json();
            if (j.latest && j.latest.title) {
              title = j.latest.title;
              body = j.latest.body || 'Đã gửi một tin nhắn';
              convId = j.latest.convId || '';
              if (convId) url = '/dashboard/inbox?conversationId=' + convId;
            } else if (j.total && j.total > 0) {
              body = 'Bạn có ' + j.total + ' tin chưa đọc';
            }
          }
        } catch (_) {
          // Fetch lỗi (mất mạng / offline) → vẫn giữ title & body mặc định
        }
      }
    }

    // Cập nhật huy hiệu số trên icon app (nếu thiết bị hỗ trợ)
    try {
      if (self.navigator && self.navigator.setAppBadge) {
        self.navigator.setAppBadge(1);
      }
    } catch (_) { }

    // Hiện notification — renotify:true → mỗi tin MỚI đều KÊU + RUNG + bung banner
    // Dùng cùng tag nên chỉ 1 thông báo, KHÔNG chồng đống.
    try {
      await self.registration.showNotification(title, {
        body: body,
        tag: 'vichat-inbox',
        renotify: true,
        vibrate: [200, 100, 200],
        icon: '/apple-touch-icon.png',
        badge: '/apple-touch-icon.png',
        data: { url: url, convId: convId }
      });
    } catch (err) {
      // Fallback cho iOS Safari hoặc trình duyệt khắt khe về NotificationOptions
      try {
        await self.registration.showNotification(title, {
          body: body,
          icon: '/apple-touch-icon.png',
        });
      } catch (_) { }
    }
  })());
});

// ──────────────────────────────────────────────
// 4. Notification Click Handler
// ──────────────────────────────────────────────

self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var data = e.notification.data || {};
  var url = data.url || '/dashboard/inbox';

  e.waitUntil((async function () {
    try {
      var all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (var i = 0; i < all.length; i++) {
        var c = all[i];
        if (c.url && c.url.indexOf(self.location.origin) === 0) {
          try { await c.focus(); } catch (_) { }
          // App ĐANG MỞ → điều hướng tới đúng hội thoại
          try { c.postMessage({ type: 'vichat-open-conv', url: url, convId: data.convId }); } catch (_) { }
          return;
        }
      }
    } catch (_) { }
    // App ĐÓNG → mở cửa sổ mới
    if (self.clients.openWindow) {
      try { await self.clients.openWindow(url); } catch (_) { }
    }
  })());
});

// ──────────────────────────────────────────────
// 5. Message listener from frontend client
// ──────────────────────────────────────────────

self.addEventListener('message', function (event) {
  if (!event.data) return;

  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (event.data.type === 'CLEAR_BADGE') {
    if (self.navigator && typeof self.navigator.clearAppBadge === 'function') {
      self.navigator.clearAppBadge().catch(function () { });
    }
  } else if (event.data.type === 'PUSH_TOKEN') {
    // Frontend gửi endpoint + token cho SW dùng khi fetch unread-summary
    _pushEndpoint = event.data.endpoint || '';
    _pushToken = event.data.token || '';
  }
});
