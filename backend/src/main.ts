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
  getRefreshCookieOptions,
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
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.set('trust proxy', 1);

  app.use(cookieParser());
  const corsOriginsRaw = process.env.CORS_ORIGINS || process.env.CORS_ORIGIN || '';
  const corsOrigins = corsOriginsRaw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const defaultDevOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5173',
  ];

  app.enableCors({
    origin: corsOrigins.length > 0 ? corsOrigins : defaultDevOrigins,
    credentials: true,
  });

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
        getRefreshCookieOptions(),
      );
      const frontendBaseUrl  = corsOrigins[0]?.replace(/\/$/, '') || 'http://localhost:5173';
      const targetPath =
      authData.user.role === Role.TEACHER
        ? '/teacher/games'
        : '/dashboard';
    const redirectUrl = new URL(
      result.returnTo || targetPath,
      frontendBaseUrl,
    ).toString();
    // Redirect user browser back to frontend
    res.redirect(302, redirectUrl);
  },
  onError: async (
    req: Request,
    res: Response,
    error: {
      code: string;
      message: string;
      statusCode: number;
      email?: string;
    },
  ) => {
    const frontendBaseUrl =
      corsOrigins[0]?.replace(/\/$/, '') || 'http://localhost:5173';
    const redirectUrl = new URL('/signin', frontendBaseUrl);
    redirectUrl.searchParams.set('error', error.message);
    redirectUrl.searchParams.set('errorCode', error.code);
    if (error.email) {
      redirectUrl.searchParams.set('email', error.email);
    }
    res.redirect(302, redirectUrl.toString());
  },
  });

  app.use('/auth/google', googleRouter);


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
