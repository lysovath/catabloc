export type AuthRole = 'TEACHER' | 'STUDENT' | 'ADMIN';

export interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  scopes?: string[];
  accessType?: 'online' | 'offline';
  prompt?: 'none' | 'consent' | 'select_account';
}

export interface GoogleOAuthTokens {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token?: string;
  scope?: string;
  id_token?: string;
}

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

export interface GoogleUserProfile {
  id: string;
  email: string;
  isEmailVerified: boolean;
  name: string;
  givenName?: string;
  familyName?: string;
  picture?: string;
}

export interface OAuthStateCookiePayload {
  state: string;
  codeVerifier: string;
  requestedRole?: AuthRole;
  returnTo?: string;
  createdAt: number;
}

export interface GoogleOAuthCallbackQuery {
  code?: string;
  state?: string;
  error?: string;
  error_description?: string;
}

export interface GoogleOAuthCallbackResult {
  tokens: GoogleOAuthTokens;
  profile: GoogleUserProfile;
  requestedRole?: AuthRole;
  returnTo?: string;
}
