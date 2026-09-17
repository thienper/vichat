import 'dotenv/config';
import dns from 'node:dns';

// Ưu tiên IPv4 trước để tránh timeout kết nối tới Apple Push Service (web.push.apple.com)
// trên các VPS không có định tuyến IPv6 quốc tế
try {
  dns.setDefaultResultOrder('ipv4first');
} catch {
  // ignore
}

import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

// Bỏ qua các log nhàn rỗi MTProto socket TIMEOUT từ GramJS
process.on('unhandledRejection', (reason: any) => {
  const errStr = String(reason?.stack || reason?.message || reason);
  if (errStr.includes('TIMEOUT') || errStr.includes('updates.js')) return;
  console.error('Unhandled Promise Rejection:', reason);
});

process.on('uncaughtException', (err: any) => {
  const errStr = String(err?.stack || err?.message || err);
  if (errStr.includes('TIMEOUT') || errStr.includes('updates.js')) return;
  console.error('Uncaught Exception:', err);
});

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Global prefix (ngoại trừ đường dẫn callback Webhook / OAuth của Facebook + Instagram)
  app.setGlobalPrefix('api/v1', {
    exclude: [
      'channels/fb-bridge/callback',
      'channels/ig-bridge/callback',
      'channels/ig-bridge/direct-callback',
    ],
  });

  // CORS — Whitelist origins từ env để tránh bất kỳ website nào cũng gọi được API.
  const defaultOrigins = [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:3002',
    'https://vichat.click',
    'https://admin.vichat.click',
    'https://api.vichat.click',
  ];
  if (process.env.FRONTEND_URL) {
    defaultOrigins.push(process.env.FRONTEND_URL);
  }
  // Tự động thêm origin từ ngrok URL (FB/IG redirect) vào CORS whitelist
  for (const envKey of ['FB_REDIRECT_URI', 'IG_REDIRECT_URI']) {
    try {
      const rawUrl = (process.env[envKey] || '').split('#')[0].trim();
      if (rawUrl) {
        const parsed = new URL(rawUrl);
        defaultOrigins.push(parsed.origin); // e.g. https://xxx.ngrok-free.dev
      }
    } catch { /* ignore invalid URLs */ }
  }
  const envOrigins = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  const allowedOrigins = Array.from(new Set([...defaultOrigins, ...envOrigins]));

  app.enableCors({
    origin: (origin, callback) => {
      // Cho phép request không có Origin (server-to-server, webhook Meta, curl) hoặc nằm trong whitelist.
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Accept',
      'ngrok-skip-browser-warning',
      'x-requested-with',
      'Origin',
    ],
  });


  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
    }),
  );

  const port = process.env.PORT || 3001;
  await app.listen(port);
  console.log(`🚀 ViChat API running on http://localhost:${port}`);
}

bootstrap().catch((err) => {
  console.error('❌ Fatal error during backend bootstrap:', err);
  process.exit(1);
});

