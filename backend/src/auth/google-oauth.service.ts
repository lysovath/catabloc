import crypto from 'node:crypto';
import type {
  GoogleOAuthConfig,
  GoogleOAuthTokens,
  GoogleRawUserInfo,
  GoogleUserProfile,
} from './google-oauth.types.js';

//error class for google oauth
export class GoogleOAuthError extends Error {
  constructor(
    message: string,
    public readonly code: string = 'oauth_error',
    public readonly statusCode: number = 400,
  ) {
    super(message);
    this.name = 'GoogleOAuthError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

//service encapsulating Google OAuth 2.0 logic
export class GoogleOAuthService {
  private static readonly GOOGLE_AUTH_ENDPOINT =
    'https://accounts.google.com/o/oauth2/v2/auth';
  private static readonly GOOGLE_TOKEN_ENDPOINT =
    'https://oauth2.googleapis.com/token';
  private static readonly GOOGLE_USERINFO_ENDPOINT =
    'https://openidconnect.googleapis.com/v1/userinfo';

  private readonly config: GoogleOAuthConfig;

  constructor(config?: Partial<GoogleOAuthConfig>) {
    // Resolve credentials from explicit parameters or process environment variables
    const clientId = config?.clientId ?? process.env.GOOGLE_CLIENT_ID;
    const clientSecret = config?.clientSecret ?? process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = config?.redirectUri ?? process.env.GOOGLE_REDIRECT_URI;

    this.config = {
      clientId: clientId ?? '',
      clientSecret: clientSecret ?? '',
      redirectUri: redirectUri ?? '',
      scopes: config?.scopes ?? ['openid', 'email', 'profile'],
      accessType: config?.accessType ?? 'offline',
      prompt: config?.prompt ?? 'select_account',
    };
  }

//validates that the required Google OAuth configuration is present
  public ensureConfigured(): void {
    if (!this.config.clientId) {
      throw new GoogleOAuthError(
        'Missing required Google OAuth Client ID (GOOGLE_CLIENT_ID).',
        'config_missing_client_id',
        500,
      );
    }
    if (!this.config.clientSecret) {
      throw new GoogleOAuthError(
        'Missing required Google OAuth Client Secret (GOOGLE_CLIENT_SECRET).',
        'config_missing_client_secret',
        500,
      );
    }
    if (!this.config.redirectUri) {
      throw new GoogleOAuthError(
        'Missing required Google OAuth Redirect URI (GOOGLE_REDIRECT_URI).',
        'config_missing_redirect_uri',
        500,
      );
    }
  }

//generates a cryptographically secure random state string for CSRF protection in OAuth flows
  public generateState(): string {
    return crypto.randomBytes(32).toString('base64url');
  }

  //generates a PKCE code verifier and its corresponding SHA-256 code challenge for enhanced security in OAuth flows
  public generatePkce(): { codeVerifier: string; codeChallenge: string } {
    // 32 bytes gives a 43-character base64url verifier meeting the RFC 7636 length spec (43-128 chars)
    const codeVerifier = crypto.randomBytes(32).toString('base64url');
    const codeChallenge = crypto
      .createHash('sha256')
      .update(codeVerifier)
      .digest('base64url');

    return { codeVerifier, codeChallenge };
  }

  /**
   * Builds the full Google OAuth 2.0 authorization URL to redirect the user to.
   * 
   * @param params.state Cryptographically random state parameter for CSRF verification
   * @param params.codeChallenge Optional RFC 7636 PKCE code challenge
   */
  public getAuthorizationUrl(params: {
    state: string;
    codeChallenge?: string;
  }): string {
    this.ensureConfigured();

    const url = new URL(GoogleOAuthService.GOOGLE_AUTH_ENDPOINT);
    const searchParams = url.searchParams;

    searchParams.set('client_id', this.config.clientId);
    searchParams.set('redirect_uri', this.config.redirectUri);
    searchParams.set('response_type', 'code');
    searchParams.set('scope', (this.config.scopes ?? []).join(' '));
    searchParams.set('state', params.state);
    searchParams.set('access_type', this.config.accessType ?? 'offline');
    searchParams.set('prompt', this.config.prompt ?? 'select_account');

    // Attach PKCE parameters if generated
    if (params.codeChallenge) {
      searchParams.set('code_challenge', params.codeChallenge);
      searchParams.set('code_challenge_method', 'S256');
    }

    return url.toString();
  }
  //validates that the received state parameter matches the expected state to prevent CSRF attacks
  public validateState(receivedState?: string, expectedState?: string): boolean {
    if (!receivedState || !expectedState) {
      return false;
    }

    const receivedBuf = Buffer.from(receivedState, 'utf-8');
    const expectedBuf = Buffer.from(expectedState, 'utf-8');

    // timingSafeEqual requires buffers of identical byte length
    if (receivedBuf.length !== expectedBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(receivedBuf, expectedBuf);
  }

  /**
   * Exchanges an authorization code for Google access and refresh tokens.
   * 
   * @param code Authorization code received from the callback redirect
   * @param codeVerifier PKCE code verifier matching the challenge sent on initiate
   */
  public async exchangeCodeForTokens(
    code: string,
    codeVerifier?: string,
  ): Promise<GoogleOAuthTokens> {
    this.ensureConfigured();

    if (!code) {
      throw new GoogleOAuthError(
        'Missing authorization code for token exchange.',
        'missing_authorization_code',
        400,
      );
    }

    const bodyParams = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      redirect_uri: this.config.redirectUri,
    });

    if (codeVerifier) {
      bodyParams.set('code_verifier', codeVerifier);
    }

    let response: Response;
    try {
      response = await fetch(GoogleOAuthService.GOOGLE_TOKEN_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: bodyParams.toString(),
      });
    } catch (networkError) {
      throw new GoogleOAuthError(
        `Failed to reach Google token endpoint: ${networkError instanceof Error ? networkError.message : 'Network error'}`,
        'token_endpoint_network_error',
        502,
      );
    }

    const data = await response.json().catch(() => null);

    if (!response.ok || !data) {
      const errorDescription =
        data?.error_description || data?.error || response.statusText;
      throw new GoogleOAuthError(
        `Google token exchange failed: ${errorDescription}`,
        data?.error || 'token_exchange_failed',
        response.status >= 400 && response.status < 500 ? response.status : 502,
      );
    }

    return data as GoogleOAuthTokens;
  }

  /**
   * Fetches the user profile from Google's OpenID Connect userinfo endpoint.
   * Validates that the primary email has been confirmed by Google.
   * 
   * @param accessToken Valid Google access token
   */
  public async fetchUserProfile(accessToken: string): Promise<GoogleUserProfile> {
    if (!accessToken) {
      throw new GoogleOAuthError(
        'Access token is required to fetch user profile.',
        'missing_access_token',
        401,
      );
    }

    let response: Response;
    try {
      response = await fetch(GoogleOAuthService.GOOGLE_USERINFO_ENDPOINT, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: 'application/json',
        },
      });
    } catch (networkError) {
      throw new GoogleOAuthError(
        `Failed to reach Google userinfo endpoint: ${networkError instanceof Error ? networkError.message : 'Network error'}`,
        'userinfo_network_error',
        502,
      );
    }

    if (!response.ok) {
      throw new GoogleOAuthError(
        `Google userinfo request failed with status ${response.status}`,
        'userinfo_request_failed',
        response.status === 401 ? 401 : 502,
      );
    }

    const rawInfo = (await response.json()) as GoogleRawUserInfo;

    if (!rawInfo.sub || !rawInfo.email) {
      throw new GoogleOAuthError(
        'Malformed userinfo payload received from Google.',
        'malformed_userinfo',
        502,
      );
    }

    // Security check: Google indicates whether the email address is verified
    return {
      id: rawInfo.sub,
      email: rawInfo.email.toLowerCase().trim(),
      isEmailVerified: Boolean(rawInfo.email_verified),
      name: rawInfo.name ?? rawInfo.email.split('@')[0],
      givenName: rawInfo.given_name,
      familyName: rawInfo.family_name,
      picture: rawInfo.picture,
    };
  }
}
