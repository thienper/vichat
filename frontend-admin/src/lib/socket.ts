import { io, Socket } from 'socket.io-client';

const WS_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001').replace(/\/+$/, '');

let adminSocket: Socket | null = null;

export function getAdminSocket(): Socket {
  if (adminSocket?.connected) return adminSocket;

  const token = typeof window !== 'undefined' ? localStorage.getItem('vichat_admin_token') : null;

  adminSocket = io(`${WS_URL}/inbox`, {
    auth: token ? { token } : {},
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10000,
  });

  adminSocket.on('connect', () => {
    console.log('[AdminSocket] Connected:', adminSocket?.id);
  });

  adminSocket.on('disconnect', (reason) => {
    console.warn('[AdminSocket] Disconnected:', reason);
  });

  return adminSocket;
}

export function disconnectAdminSocket(): void {
  if (adminSocket) {
    adminSocket.disconnect();
    adminSocket = null;
  }
}
