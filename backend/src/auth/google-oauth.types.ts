/**
 * Google OAuth 2.0 Type Definitions
 * 
 * Strict type contracts for Google OAuth configuration, token responses,
 * OpenID Connect user profile data, and state management.
 */

/**
 * Configuration options required to initialize the Google OAuth service.
 */
export interface GoogleOAuthConfig {
  /** Google OAuth 2.0 Client ID obtained from Google Cloud Console */
  clientId: string;
  /** Google OAuth 2.0 Client Secret obtained from Google Cloud Console */
  clientSecret: string;
  /** Exactly matched redirect URI registered in Google Cloud Console */
  redirectUri: string;
  /**
   * OAuth 2.0 scopes requested from the user.
   * Default: ['openid', 'email', 'profile']
   */
  scopes?: string[];
  /**
   * Access type: 'offline' provides a refresh token on first consent.
   * Default: 'offline'
   */
  accessType?: 'online' | 'offline';
  /**
   * Prompt behavior:
   * - 'consent': Forces consent screen (guarantees refresh_token on first grant)
   * - 'select_account': Allows switching between multiple signed-in Google accounts
   * - 'none': Fails silently if user is not already authorized
   * Default: 'select_account'
   */
  prompt?: 'none' | 'consent' | 'select_account';
}

/**
 * Token response returned by Google's OAuth 2.0 token endpoint (RFC 6749 §5.1).
 */
export interface GoogleOAuthTokens {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  scope?: string;
  id_token?: string;
}

/**
 * Raw user info schema returned by Google's OpenID Connect userinfo endpoint.
 * Reference: https://openidconnect.googleapis.com/v1/userinfo
 */
export interface GoogleRawUserInfo {
  sub: string;
  email: string;
  email_verified: boolean;
  name?: string;
  given_name?: string;
  family_name?: string;
  picture?: string;
  locale?: string;
}

/**
 * Normalized user profile for consistent downstream consumption.
 */
export interface GoogleUserProfile {
  /** Unique, persistent Google Subject Identifier (sub) */
  id: string;
  /** User's primary email address */
  email: string;
  /** Whether Google has verified ownership of this email */
  isEmailVerified: boolean;
  /** Full display name */
  name: string;
  /** First name */
  givenName?: string;
  /** Last name */
  familyName?: string;
  /** Avatar profile image URL */
  picture?: string;
}

/**
 * Payload persisted in the secure HTTP-only state cookie.
 * Encapsulates CSRF state, PKCE code verifier, and post-login redirection target.
 */
export interface OAuthStateCookiePayload {
  /** Cryptographically random anti-CSRF token */
  state: string;
  /** RFC 7636 PKCE code verifier string */
  codeVerifier: string;
  /** Optional sanitized internal application path to redirect to after authentication */
  returnTo?: string;
  /** Timestamp (epoch ms) when the authentication transaction was initiated */
  createdAt: number;
}

/**
 * Expected query parameters on the redirect callback route from Google.
 */
export interface GoogleOAuthCallbackQuery {
  code?: string;
  state?: string;
  error?: string;
  error_description?: string;
}

/**
 * Result returned upon successful callback processing.
 */
export interface GoogleOAuthCallbackResult {
  tokens: GoogleOAuthTokens;
  profile: GoogleUserProfile;
  returnTo?: string;
}
