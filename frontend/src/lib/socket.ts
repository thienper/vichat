import { io, Socket } from 'socket.io-client';

/**
 * Socket.IO client singleton cho InboxGateway (namespace: /inbox).
 * Kết nối WebSocket tới backend để nhận tin nhắn realtime.
 *
 * P0 Security: Token chỉ gửi qua `auth` payload của Socket.IO (mã hóa trong
 * upgrade frame), KHÔNG gửi qua query string. Query string bị log trong nginx
 * access log, Express debug, browser referer → rò rỉ token.
 */

const WS_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001').replace(/\/+$/, '');

let socket: Socket | null = null;

/**
 * Lấy hoặc tạo Socket.IO connection tới /inbox namespace.
 * Tự động gửi JWT token từ localStorage để xác thực (qua auth channel, không qua query).
 */
export function getInboxSocket(): Socket {
  if (socket?.connected) return socket;

  const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;

  socket = io(`${WS_URL}/inbox`, {
    auth: token ? { token } : {},
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10000,
  });

  socket.on('connect', () => {
    console.log('[InboxSocket] Connected:', socket?.id);
  });

  socket.on('disconnect', (reason) => {
    console.warn('[InboxSocket] Disconnected:', reason);
  });

  socket.on('connect_error', (err) => {
    console.warn('[InboxSocket] Connection error (retrying...):', err.message);
  });

  socket.on('account_blocked', (data?: { message?: string }) => {
    console.warn('[InboxSocket] Account has been blocked by admin:', data?.message);
    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('user');
      disconnectInboxSocket();
      window.location.href = '/login?error=blocked';
    }
  });

  return socket;
}

/**
 * Ngắt kết nối socket (gọi khi logout hoặc unmount toàn bộ app)
 */
export function disconnectInboxSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
