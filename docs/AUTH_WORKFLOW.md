# Catabloc Backend Authentication Architecture & Workflow

This document explains the technical architecture, security mechanisms, endpoints, and step-by-step lifecycles of the Catabloc authentication system located in [`backend/src/auth/`](../backend/src/auth/).

---

## 1. High-Level Architecture

The authentication system combines **two distinct flows**:
1. **Local Dual-Token Flow (Email + Password + OTP Verification)**: Built on NestJS, Passport JWT, bcrypt, and Resend.
2. **Google OAuth 2.0 + OpenID Connect (PKCE + Anti-CSRF Flow)**: Built with native Node.js APIs (`node:crypto`, `fetch`), Express Router, and OpenID Connect.

```
                    ┌────────────────────────────────────────────────────────┐
                    │                      Client / UI                       │
                    └───────────────────┬────────────────────────────────┬───┘
                                        │                                │
            1. Email / Password + OTP   │                                │ 2. OAuth 2.0
                                        ▼                                ▼
                    ┌─────────────────────────┐     ┌────────────────────────────────────┐
                    │  NestJS AuthController  │     │   Express googleOAuthRouter        │
                    │      (/auth/*)          │     │        (/auth/google/*)            │
                    └───────────┬─────────────┘     └─────────────────┬──────────────────┘
                                │                                     │
                                ▼                                     ▼
                    ┌─────────────────────────┐     ┌────────────────────────────────────┐
                    │       AuthService       │     │        GoogleOAuthService          │
                    └───────┬─────────┬───────┘     └─────────────────┬──────────────────┘
                            │         │                               │
                Bcrypt & JWT│         │DB Queries                     │Tokens & Profile
                            ▼         ▼                               ▼
                     [ JwtService ] [ UsersService / Prisma ]   [ Google Identity APIs ]
```

---

## 2. Token Security Model (Dual-Token Strategy)

To safeguard against token theft and cross-site scripting (XSS):
- **Access Token**: Short-lived (**15 minutes**).
  - Stored strictly **in-memory** on client applications (never written to `localStorage` or `sessionStorage`).
  - Passed via HTTP header: `Authorization: Bearer <accessToken>`.
  - Signed with `JWT_SECRET` containing payload: `{ sub: userId, email, role, type: 'access' }`.
- **Refresh Token**: Long-lived (**7 days**).
  - Transmitted inside a secure, tamper-resistant cookie named `refreshToken`.
  - Cookie flags:
    - `httpOnly: true` (JavaScript cannot access or read the cookie, neutralizing XSS theft).
    - `secure: true` in production (enforces HTTPS only).
    - `sameSite: 'lax'` (prevents cross-site request forgery while enabling top-level navigations).
    - `path: '/'`.
  - Signed with `JWT_SECRET` containing payload: `{ sub: userId, email, type: 'refresh' }`.

---

## 3. Local Authentication Flow (Step-by-Step)

### 3.1 Registration (`POST /auth/signup`)
- **Payload**: `{ email, username, password }`
- **Password Hashing**: `bcrypt.hash(password, 10)` (salted 10 rounds).
- **Anti-Enumeration & Security Cases**:
  - **Case 1 (Existing & Verified Account)**: Does *not* reveal the account exists to the caller. Dispatches an "Account Already Exists" alert email via `MailService.sendAccountExistsNotification` and returns a generic success message.
  - **Case 2 (Existing but Unverified Account)**: Allows re-registration. Updates password hash, username, generates a fresh 6-digit OTP with a 15-minute expiration (`verificationCodeExpiresAt`), and re-sends the code.
  - **Case 3 (New User)**: Creates user record in PostgreSQL via Prisma with `isEmailVerified: false`. Generates a 6-digit numeric OTP and emails it.

### 3.2 Email Verification (`POST /auth/verify-email`)
- **Payload**: `{ email, code }`
- Validates that:
  - Account exists and is not already verified.
  - Verification code has not expired (`Date.now() <= verificationCodeExpiresAt`).
  - Code matches the database record.
- Marks `isEmailVerified: true` and clears the temporary verification code in the database.

### 3.3 Resending Code (`POST /auth/resend-code`)
- **Payload**: `{ email }`
- Validates if the user is unverified.
- Generates a fresh 6-digit OTP, updates the expiration (+15 minutes), and sends the email.
- Returns a generic message to prevent account enumeration.

### 3.4 Login (`POST /auth/signin`)
- **Payload**: `{ email, password }`
- Validates user existence and verifies password using `bcrypt.compare`.
- **Strict Verification Gate**: If `isEmailVerified === false`, immediately rejects with `403 Forbidden` (`"Please verify your email before logging in..."`).
- If valid:
  - Generates both access token and refresh token.
  - Sets the `refreshToken` `httpOnly` cookie on the response.
  - Returns `{ accessToken, user: SanitizedUser }` (strips password hash, verification tokens).

### 3.5 Silent Token Refresh (`POST /auth/refresh`)
- Reads the `refreshToken` cookie from incoming request headers (`req.cookies.refreshToken`).
- Cryptographically verifies signature and ensures `payload.type === 'refresh'`.
- Validates that the user still exists in the database.
- Issues a **new access token** and **rotates the refresh token** cookie.

### 3.6 Logout (`POST /auth/logout`)
- Clears the `refreshToken` `httpOnly` cookie (`maxAge: 0`).

### 3.7 Protected Profile (`GET /auth/me`)
- Guarded by `@UseGuards(JwtAuthGuard)`.
- Extracts `Bearer <token>` from the `Authorization` header.
- `JwtStrategy` validates the token, queries the user by `sub` (ID), sanitizes private fields, and injects user into `req.user`.
- Accessed in controller via custom `@CurrentUser()` decorator.

---

## 4. Role-Based Access Control (RBAC)

- **Role Enum** (defined in Prisma):
  - `STUDENT` (default role for all new signups)
  - `TEACHER`
  - `ADMIN`
- **Enforcement Mechanics**:
  - Decorator: `@Roles(Role.TEACHER, Role.ADMIN)` attaches required roles via NestJS `Reflector`.
  - Guard: `RolesGuard` (`src/auth/guards/roles.guard.ts`) inspects `req.user.role` against required metadata.
  - If role does not match, throws `403 ForbiddenException`.

---

## 5. Google OAuth 2.0 & OpenID Connect Flow

Mounted at `/auth/google` in `main.ts`, handling the third-party identity flow without external passport bloat:

```
User Browser                  Backend (/auth/google)                 Google Auth / OpenID
     │                                  │                                     │
     │── 1. GET /auth/google ──────────>│                                     │
     │                                  │── Generates state + PKCE verifier   │
     │                                  │── Sets httpOnly `oauth_state` cookie│
     │<── 2. 302 Redirect to Google ────│                                     │
     │                                                                        │
     │── 3. Authenticates & Grants Consent ──────────────────────────────────>│
     │                                                                        │
     │<── 4. Redirect with ?code=...&state=... ───────────────────────────────│
     │                                  │                                     │
     │── 5. GET /auth/google/callback ─>│                                     │
     │   (with code, state, & cookie)   │── Timing-safe state check           │
     │                                  │── Consumes state cookie (anti-replay│
     │                                  │── 6. Exchange code for tokens ─────>│
     │                                  │<── Returns Google Access Token ─────│
     │                                  │                                     │
     │                                  │── 7. Fetch user profile ───────────>│
     │                                  │<── Returns Google User Info ────────│
     │                                  │                                     │
     │<── 8. JSON Result / User Info ───│ (Verifies email_verified: true)     │
```

### 5.1 Security Controls in OAuth:
1. **CSRF State Parameter**:
   - `GoogleOAuthService.generateState()` creates 32 cryptographically random bytes (`base64url`).
   - Stored in a temporary `httpOnly`, `SameSite=Lax` cookie (`oauth_state`) with a 10-minute TTL.
   - Upon callback redirect, `crypto.timingSafeEqual` verifies that query `state === cookie.state`, neutralizing timing attacks.
   - The cookie is wiped immediately to prevent replay attacks.
2. **RFC 7636 PKCE (Proof Key for Code Exchange)**:
   - Creates a random `codeVerifier` and derives a SHA-256 `codeChallenge`.
   - Sends `code_challenge` to Google on initiation; verifies `code_verifier` on code exchange, preventing authorization code interception.
3. **Open Redirect Defense**:
   - `sanitizeReturnTo()` verifies any target return URI starts with `/` and rejects protocol-relative destinations like `//attacker.com`.
4. **Email Verification Verification**:
   - Explicitly confirms `email_verified: true` from Google’s `/v1/userinfo` before granting access.

---

## 6. Directory File Index

| File | Purpose |
| :--- | :--- |
| [`auth.controller.ts`](../backend/src/auth/auth.controller.ts) | HTTP controller exposing `/auth/signup`, `/signin`, `/verify-email`, `/resend-code`, `/refresh`, `/logout`, and `/me`. |
| [`auth.service.ts`](../backend/src/auth/auth.service.ts) | Core business logic: password hashing, OTP flow, token signing, anti-enumeration logic. |
| [`auth.module.ts`](../backend/src/auth/auth.module.ts) | NestJS module wiring up `JwtModule`, `PassportModule`, `UsersModule`, and `MailModule`. |
| [`strategies/jwt.strategy.ts`](../backend/src/auth/strategies/jwt.strategy.ts) | Passport strategy extracting Bearer JWTs and resolving `req.user`. |
| [`guards/jwt-auth.guard.ts`](../backend/src/auth/guards/jwt-auth.guard.ts) | Guard enforcing valid Bearer JWT. |
| [`guards/optional-jwt-auth.guard.ts`](../backend/src/auth/guards/optional-jwt-auth.guard.ts) | Guard allowing unauthenticated requests while still attaching user if token is present. |
| [`guards/roles.guard.ts`](../backend/src/auth/guards/roles.guard.ts) | Guard enforcing RBAC (`STUDENT`, `TEACHER`, `ADMIN`). |
| [`google-oauth.router.ts`](../backend/src/auth/google-oauth.router.ts) | Express Router managing `/auth/google` initiation and `/callback` lifecycle. |
| [`google-oauth.service.ts`](../backend/src/auth/google-oauth.service.ts) | Google OAuth 2.0 PKCE, state generation, token exchange, and OpenID userinfo fetching. |
| [`google-oauth.types.ts`](../backend/src/auth/google-oauth.types.ts) | TypeScript interfaces for OAuth tokens, OpenID profile, and state payloads. |
