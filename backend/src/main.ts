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

  // Global prefix (ngoại trừ đường dẫn callback Webhook / OAuth của Facebook)
  app.setGlobalPrefix('api/v1', {
    exclude: ['channels/fb-bridge/callback'],
  });

  // CORS — Whitelist origins từ env để tránh bất kỳ website nào cũng gọi được API.
  // P0 Security: trước đây dùng `origin: true` (reflect any origin) → bất kỳ trang
  // web nào cũng có thể CSRF/dump token từ victim. Bây giờ chỉ chấp nhận origins
  // trong ALLOWED_ORIGINS (comma-separated). Ở dev mặc định cho phép localhost:3000.
  const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  app.enableCors({
    origin: (origin, callback) => {
      // Cho phép request không có Origin (server-to-server, webhook Meta, curl) hoặc
      // nằm trong whitelist. Server-to-server đã có auth riêng (verify_token / signed request).
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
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
bootstrap();
