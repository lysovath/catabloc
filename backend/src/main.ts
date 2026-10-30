import { NestFactory } from '@nestjs/core';
import { Logger, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import type { Request, Response } from 'express';
import { Role } from '@prisma/client';
import { AppModule } from './app.module.js';
import { ObserveInstrument } from './observe.js';
import {
  createGoogleOAuthRouter,
  GoogleOAuthCallbackResult,
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_OPTIONS,
  AuthService,
} from './auth/index.js';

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

  const authService = app.get(AuthService);

  app.use(cookieParser());

  // Mount Google OAuth router with full NestJS user persistence & role integration
  const googleRouter = createGoogleOAuthRouter({
    onSuccess: async (
      req: Request,
      res: Response,
      result: GoogleOAuthCallbackResult,
    ) => {
      const mappedRole =
        result.requestedRole === 'TEACHER' ? Role.TEACHER : Role.STUDENT;

      const authData = await authService.handleGoogleUser({
        googleProfile: result.profile,
        requestedRole: mappedRole,
      });

      // Attach secure httpOnly refresh cookie
      res.cookie(
        REFRESH_COOKIE_NAME,
        authData.refreshToken,
        REFRESH_COOKIE_OPTIONS,
      );

      // Return standardized JSON response
      res.status(200).json({
        status: 'success',
        accessToken: authData.accessToken,
        user: authData.user,
        isNewUser: authData.isNewUser,
        returnTo: result.returnTo,
      });
    },
  });

  app.use('/auth/google', googleRouter);

  app.enableCors({
    origin: process.env.CORS_ORIGINS?.split(',').map((origin) => origin.trim()) ?? [],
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
        'Features role-based authentication (STUDENT, TEACHER), JWT Bearer access tokens, email OTP verification, and Google OAuth 2.0 PKCE.',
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
      'User sign-up (Student/Teacher), email verification, resend OTP, sign-in, and /me profile endpoints',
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
