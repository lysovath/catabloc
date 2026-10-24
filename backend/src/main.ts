import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module.js';
import { ObserveInstrument } from './observe.js';

try {
  process.loadEnvFile?.();
} catch {
  // Ignore if .env is missing or already loaded
}

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });

  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.set('trust proxy', 1);

  app.use(cookieParser());

  const corsOriginsRaw = process.env.CORS_ORIGINS || process.env.CORS_ORIGIN || '';
  const corsOrigins = corsOriginsRaw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors({
    origin: corsOrigins.length > 0 ? corsOrigins : [],
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Catabloc API')
    .setDescription(
      'Interactive OpenAPI documentation for the Catabloc gamified educational platform.\n\n' +
        'Features authentication (JWT Bearer), email verification via 6-digit numeric OTPs (Resend), user profiles, and game progress tracking.',
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Enter your JWT access token (e.g. Bearer eyJhbGci...)',
        in: 'header',
      },
      'JWT-auth',
    )
    .addTag(
      'Authentication',
      'User sign-up, email verification, resend OTP, sign-in, and /me profile endpoints',
    )
    .addTag('System', 'Service health check and status')
    .build();

  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document, {
    customSiteTitle: 'Catabloc API Documentation',
  });

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
  logger.log(`Catabloc Backend running on: http://localhost:${port}`);
  logger.log(`Swagger Documentation available at: http://localhost:${port}/api/docs`);
}
await bootstrap();
