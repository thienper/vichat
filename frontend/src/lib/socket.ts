import { io, Socket } from 'socket.io-client';

/**
 * Socket.IO client singleton cho InboxGateway (namespace: /inbox).
 * Kết nối WebSocket tới backend để nhận tin nhắn realtime.
 */

const WS_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001').replace(/\/+$/, '');

let socket: Socket | null = null;

/**
 * Lấy hoặc tạo Socket.IO connection tới /inbox namespace.
 * Tự động gửi JWT token từ localStorage để xác thực.
 */
export function getInboxSocket(): Socket {
  if (socket?.connected) return socket;

  const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;

  socket = io(`${WS_URL}/inbox`, {
    auth: { token: token || '' },
    query: { token: token || '' },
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
