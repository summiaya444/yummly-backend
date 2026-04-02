/* eslint-disable @typescript-eslint/no-unsafe-call */
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // ── Security ──────────────────────────────────────────────────────────────
  // helmet adds security HTTP headers automatically
  app.use(helmet());

  // Allow Flutter app to call this API (CORS)
  app.enableCors({
    origin: '*', // In production replace with your Flutter app domain
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  });

  // ── Global prefix ─────────────────────────────────────────────────────────
  // Every route will start with /api/v1 e.g. /api/v1/auth/login
  app.setGlobalPrefix('api/v1');

  // ── Validation ────────────────────────────────────────────────────────────
  // Automatically validates all incoming request bodies using class-validator
  // whitelist: strips any fields not defined in the DTO
  // forbidNonWhitelisted: throws error if unknown fields are sent
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true, // auto-converts strings to numbers etc.
    }),
  );

  // ── Global filters & interceptors ─────────────────────────────────────────
  // All errors return a consistent JSON format
  // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
  app.useGlobalFilters(new HttpExceptionFilter());
  // All successful responses are wrapped in { success: true, data: ... }
  app.useGlobalInterceptors(new ResponseInterceptor());

  // ── Swagger API Docs ──────────────────────────────────────────────────────
  // Visit http://localhost:3000/api/docs to see all your endpoints
  const config = new DocumentBuilder()
    .setTitle('Yummly API')
    .setDescription('Backend API for Yummly food delivery app')
    .setVersion('1.0')
    .addBearerAuth() // adds "Authorize" button in Swagger UI
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  // ── Start server ──────────────────────────────────────────────────────────
  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`🚀 Yummly API running on: http://localhost:${port}/api/v1`);
  console.log(`📖 Swagger docs at:       http://localhost:${port}/api/docs`);
}

bootstrap();
