import { Router, type Request, type Response, type CookieOptions } from 'express';
import {
  GoogleOAuthService,
  GoogleOAuthError,
} from './google-oauth.service.js';
import type {
  AuthRole,
  GoogleOAuthCallbackResult,
  OAuthStateCookiePayload,
} from './google-oauth.types.js';

export const OAUTH_COOKIE_NAME = 'oauth_state';

export function getOAuthCookieOptions(): CookieOptions {
  const isProduction = process.env.NODE_ENV === 'production';
  const isSecure = isProduction || process.env.COOKIE_SECURE === 'true';
  const sameSiteEnv = process.env.COOKIE_SAME_SITE as CookieOptions['sameSite'];

  return {
    httpOnly: true,
    secure: isSecure,
    sameSite: sameSiteEnv ?? (isSecure ? 'none' : 'lax'),
    maxAge: 10 * 60 * 1000,
    path: '/',
    ...(isSecure && isProduction ? { partitioned: true } : {}),
    ...(process.env.COOKIE_DOMAIN ? { domain: process.env.COOKIE_DOMAIN } : {}),
  };
}

export const OAUTH_COOKIE_OPTIONS: CookieOptions = {
  get httpOnly() {
    return getOAuthCookieOptions().httpOnly;
  },
  get secure() {
    return getOAuthCookieOptions().secure;
  },
  get sameSite() {
    return getOAuthCookieOptions().sameSite;
  },
  get maxAge() {
    return getOAuthCookieOptions().maxAge;
  },
  get path() {
    return getOAuthCookieOptions().path;
  },
  get domain() {
    return getOAuthCookieOptions().domain;
  },
  get partitioned() {
    return getOAuthCookieOptions().partitioned;
  },
};

export interface GoogleOAuthRouterOptions {
  service?: GoogleOAuthService;

  onSuccess?: (
    req: Request,
    res: Response,
    result: GoogleOAuthCallbackResult,
  ) => Promise<void> | void;

  onError?: (
    req: Request,
    res: Response,
    error: {
      code: string;
      message: string;
      statusCode: number;
      email?: string;
    },
  ) => Promise<void> | void;
}

/**
 * Sanitizes returnTo redirect destination to prevent open redirect vulnerabilities.
 * Allows only relative paths starting with a single '/' (e.g. '/dashboard', not '//evil.com').
 */
function sanitizeReturnTo(returnTo?: unknown): string | undefined {
  if (typeof returnTo !== 'string') {
    return undefined;
  }
  const trimmed = returnTo.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  return undefined;
}

// Creates an Express router for Google OAuth 2.0 authentication flows, supporting role parameter
export function createGoogleOAuthRouter(
  options: GoogleOAuthRouterOptions = {},
): Router {
  const router = Router();
  const service = options.service ?? new GoogleOAuthService();

  // Login handler: generates state, PKCE, captures role, and redirects to Google OAuth
  const handleInitiate = (req: Request, res: Response): void => {
    try {
      const state = service.generateState();
      const { codeVerifier, codeChallenge } = service.generatePkce();

      // Capture requested role (TEACHER | STUDENT)
      const requestedRole: AuthRole | undefined = service.parseRole(req.query.role);

      // Validate and preserve optional post-login redirect path
      const returnTo = sanitizeReturnTo(req.query.returnTo);

      // Store state payload in a secure, tamper-resistant HTTP-only cookie
      const payload: OAuthStateCookiePayload = {
        state,
        codeVerifier,
        requestedRole,
        returnTo,
        createdAt: Date.now(),
      };

      res.cookie(
        OAUTH_COOKIE_NAME,
        JSON.stringify(payload),
        getOAuthCookieOptions(),
      );

      // Construct Google authorization URL and redirect user
      const authorizationUrl = service.getAuthorizationUrl({
        state,
        codeChallenge,
      });

      res.redirect(302, authorizationUrl);
    } catch (err) {
      const statusCode = err instanceof GoogleOAuthError ? err.statusCode : 500;
      const message =
        err instanceof Error ? err.message : 'Failed to initiate Google OAuth';
      res.status(statusCode).json({ error: 'oauth_initiation_failed', message });
    }
  };

  /**
   * CALLBACK REDIRECT HANDLER
   * Validates state, exchanges auth code for tokens, and fetches the verified user profile.
   */
  const handleCallback = async (req: Request, res: Response): Promise<void> => {
    let fetchedEmail: string | undefined;

    // Helper to safely clear the one-time state cookie
    const clearStateCookie = () => {
      res.clearCookie(OAUTH_COOKIE_NAME, {
        ...getOAuthCookieOptions(),
        maxAge: 0,
      });
    };

    // Helper to dispatch standard or custom error response
    const respondWithError = async (
      code: string,
      message: string,
      statusCode: number,
      email?: string,
    ) => {
      clearStateCookie();
      if (options.onError) {
        await options.onError(req, res, { code, message, statusCode, email });
        return;
      }
      res.status(statusCode).json({ error: code, message, email });
    };

    try {
      const { code, state, error, error_description } = req.query as {
        code?: string;
        state?: string;
        error?: string;
        error_description?: string;
      };

      // Edge Case: User cancelled consent or Google reported an authorization error
      if (error) {
        await respondWithError(
          error,
          error_description || 'Authorization was cancelled or denied by user.',
          error === 'access_denied' ? 401 : 400,
        );
        return;
      }

      // Read and parse state cookie
      const rawCookie = req.cookies?.[OAUTH_COOKIE_NAME];
      if (!rawCookie) {
        await respondWithError(
          'missing_state_cookie',
          'OAuth session expired or cookie blocked by browser.',
          403,
        );
        return;
      }

      let storedPayload: OAuthStateCookiePayload;
      try {
        storedPayload =
          typeof rawCookie === 'string' ? JSON.parse(rawCookie) : rawCookie;
      } catch {
        await respondWithError(
          'corrupted_state_cookie',
          'OAuth state cookie could not be parsed.',
          400,
        );
        return;
      }

      // Security Critical: Timing-safe CSRF state comparison & single-use eviction
      const isStateValid = service.validateState(state, storedPayload.state);
      clearStateCookie(); // Consume token immediately to prevent replay attacks

      if (!isStateValid) {
        await respondWithError(
          'invalid_state',
          'CSRF state mismatch. Authentication request rejected.',
          403,
        );
        return;
      }

      // Edge Case: Missing authorization code
      if (!code) {
        await respondWithError(
          'missing_code',
          'Authorization code was not returned by Google.',
          400,
        );
        return;
      }

      // Exchange authorization code for tokens (with PKCE verification)
      const tokens = await service.exchangeCodeForTokens(
        code,
        storedPayload.codeVerifier,
      );

      // Fetch OpenID Connect user profile
      const profile = await service.fetchUserProfile(tokens.access_token);
      fetchedEmail = profile.email;

      // Security Safeguard: Verify email address ownership with Google
      if (!profile.isEmailVerified) {
        await respondWithError(
          'unverified_email',
          'The Google account email is not verified.',
          403,
          profile.email,
        );
        return;
      }

      // Authentication successful
      const callbackResult: GoogleOAuthCallbackResult = {
        tokens,
        profile,
        requestedRole: storedPayload.requestedRole,
        returnTo: storedPayload.returnTo,
      };

      if (options.onSuccess) {
        await options.onSuccess(req, res, callbackResult);
        return;
      }

      // Default JSON response
      res.status(200).json({
        status: 'success',
        user: profile,
        requestedRole: storedPayload.requestedRole || 'STUDENT',
        tokens: {
          access_token: tokens.access_token,
          token_type: tokens.token_type,
          expires_in: tokens.expires_in,
          refresh_token: tokens.refresh_token,
          id_token: tokens.id_token,
        },
        returnTo: storedPayload.returnTo,
      });
    } catch (err) {
      const statusCode =
        err instanceof GoogleOAuthError
          ? err.statusCode
          : typeof (err as any)?.getStatus === 'function'
            ? (err as any).getStatus()
            : typeof (err as any)?.status === 'number'
              ? (err as any).status
              : 500;
      const message =
        err instanceof Error ? err.message : 'An unexpected OAuth error occurred';
      const code =
        err instanceof GoogleOAuthError
          ? err.code
          : statusCode === 403
            ? 'unverified_local_account'
            : (err as any)?.response?.error || 'oauth_internal_error';

      await respondWithError(code, message, statusCode, fetchedEmail);
    }
  };

  // Mount endpoints
  // Supports both mounting at root: /google & /google/callback
  // Or mounting under a prefix like app.use('/auth/google', router): / & /callback
  router.get('/', handleInitiate);
  router.get('/login', handleInitiate);
  router.get('/google', handleInitiate);

  router.get('/callback', handleCallback);
  router.get('/google/callback', handleCallback);

  return router;
}

export const googleOAuthRouter = createGoogleOAuthRouter();
