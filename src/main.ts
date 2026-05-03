import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

// ─── main.ts — the entry point ────────────────────────────────────────────────
// NestJS bootstraps from here. Think of this like app.listen() in Express.
// Keep this file minimal — configuration belongs in AppModule or interceptors.

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'], // customize log levels
  });

  // Global prefix — all routes become /api/auth/... etc.
  app.setGlobalPrefix('api');

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  console.log(`🚀 Server running on http://localhost:${port}/api`);
}

bootstrap();