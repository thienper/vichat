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

  // CORS — Cho phép origin linh hoạt để tránh lỗi Failed to fetch
  app.enableCors({
    origin: true,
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
