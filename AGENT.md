# CATABLOC — AI Agent & Developer Guide (`AGENT.md`)

Welcome to the **Catabloc** codebase! This document outlines the project architecture, design system, coding standards, and collaborative agent workflow.

---

## 1. Project Overview

**Catabloc** is a gamified educational platform designed to make learning algorithms and computer science fundamentals as engaging and tactile as playing classic arcade puzzle games.

- **Stack**: React 19, Vite 8, Tailwind CSS v4, React Router DOM v7.
- **Design Language**: Retro-modern arcade aesthetic (pixel cat mascot, bold typography, 3D extruded buttons with tactile click physics, stark black/white contrast).

---

## 2. Directory & Component Architecture

The codebase follows a scalable layered component structure prepared for rapid feature expansion:

```
catabloc/
├── backend/                      # NestJS TypeScript backend
│   ├── prisma/
│   │   ├── migrations/           # Version-controlled DB migrations
│   │   └── schema.prisma         # Prisma schema (PostgreSQL, Role, User + verification)
│   ├── src/
│   │   ├── auth/                 # Authentication, JWT, guards, DTOs
│   │   ├── mail/                 # Resend email delivery & OTP service
│   │   ├── users/                # User entity persistence & domain queries
│   │   ├── prisma/               # Global Prisma database access
│   │   ├── app.controller.ts     # Root controller
│   │   ├── app.module.ts         # Root module
│   │   ├── observe.ts            # @nestjs/observe instrumentation
│   │   └── main.ts               # App entry point with CORS & ValidationPipe
│   ├── test/                     # E2E test suite
│   ├── nest-cli.json             # Nest CLI configuration
│   ├── package.json              # Backend dependencies & scripts
│   └── tsconfig.json             # TypeScript configuration
├── frontend/
│   ├── public/
│   │   └── favicon.svg           # Tab icon (matching pixel cat logo)
│   ├── src/
│   │   ├── assets/
│   │   │   ├── catabloc-logo.svg # Vector pixel cat mascot & brand logo
│   │   │   └── catabloc-logo.png # High-res PNG logo
│   │   ├── components/
│   │   │   ├── layout/           # Persistent layout shells
│   │   │   │   ├── Navbar.jsx    # Header with logo, links, dynamic auth badge
│   │   │   │   ├── Footer.jsx    # Multi-column footer & copyright bar
│   │   │   │   ├── ProtectedRoute.jsx # Guard requiring authentication
│   │   │   │   └── index.js
│   │   │   ├── ui/               # Atomic design primitives
│   │   │   │   ├── Button.jsx    # 3D retro arcade, neo, and pill buttons
│   │   │   │   ├── Input.jsx     # Retro pill & neo-brutalist input with bold label
│   │   │   │   ├── OtpInput.jsx  # 6-box individual digit OTP input with auto-advance & paste
│   │   │   │   ├── Modal.jsx     # Retro dialog with backdrop blur
│   │   │   │   ├── CatDialogue.jsx # Cat mascot with neo-brutalist speech tail
│   │   │   │   └── index.js
│   │   │   ├── sections/         # Feature blocks & sections
│   │   │   │   ├── HeroSection.jsx
│   │   │   │   └── index.js
│   │   │   └── index.js          # Main components barrel export
│   │   ├── context/              # Global React state & providers
│   │   │   ├── auth-context.js   # React AuthContext definition
│   │   │   ├── AuthContext.jsx   # In-memory access token & silent refresh provider
│   │   │   ├── useAuth.js        # useAuth hook
│   │   │   └── index.js
│   │   ├── pages/                # Route & page-level containers
│   │   │   ├── LandingPage.jsx   # Minimalist, full-height landing page
│   │   │   ├── SignUpPage.jsx    # Dedicated sign-up with in-card 6-digit OTP
│   │   │   ├── SignInPage.jsx    # Dedicated sign-in with verification fallback
│   │   │   ├── DashboardPage.jsx # Protected mock dashboard with player stats & HUD
│   │   │   ├── NotFoundPage.jsx  # 404 page ("Lost in the Null Abyss")
│   │   │   └── index.js
│   │   ├── App.jsx               # Application root with AuthProvider & React Router
│   │   ├── main.jsx              # Vite React entry point
│   │   └── index.css             # Tailwind v4 theme & button styles
│   ├── package.json
│   └── vite.config.js
└── AGENT.md                      # Agent & engineering handbook
```

### Application Routes

| Path | Component | Auth Required | Description |
|------|-----------|---------------|-------------|
| `/` | `LandingPage` | No | Minimal hero page with top Navbar, centered CTA, and Footer |
| `/signup` | `SignUpPage` | No | Neo-brutalist card, cat speech bubble, and in-card 6-digit OTP verification |
| `/signin` | `SignInPage` | No | Neo-brutalist card, cat speech bubble, credentials form, and unverified fallback |
| `/dashboard` | `DashboardPage` | **Yes** (`ProtectedRoute`) | Protected command center with `/auth/me` sync, player RPG stats (XP, level, streak), quest logs, and retro 3D logout |
| `*` | `NotFoundPage` | No | 404 error page with glowing 404, corrupted block diagnostic, and 3D warp button |

### Import Conventions

Components expose barrel exports (`index.js`) at each level. Prefer clean named imports:
```javascript
// Layered imports
import { Navbar, Footer } from '@/components/layout'
import { Button, Input, Modal, CatDialogue } from '@/components/ui'
import { HeroSection } from '@/components/sections'
import { LandingPage, SignUpPage, SignInPage } from '@/pages'

// Or root barrel import
import { Navbar, Footer, Button, Input, Modal, CatDialogue, HeroSection } from '@/components'
```

---

## 3. Design System & Theme Configuration

Theme tokens are declared in `frontend/src/index.css` via the native Tailwind CSS v4 `@theme` directive:

### 3.1 Colors
- `--color-brand-blue`: `#0c02dd` (Primary cobalt arcade blue)
- `--color-brand-blue-hover`: `#160be8` (Interactive hover state)
- `--color-brand-blue-shadow`: `#06006e` (Deep 3D bottom bevel shadow)
- `--color-brand-black`: `#000000` (Stark navbar & footer background)
- `--color-brand-white`: `#F9FAFB` (Subtle off-white background & card fill)
- `--color-white`: `#F9FAFB` (Global Tailwind white override)

### 3.2 Typography
Loaded via Google Fonts in `frontend/index.html`:
- **`Silkscreen`** (`font-retro`): Arcade/pixel font used for buttons, badges, and accents.
- **`Inter`** (`font-sans`): Clean, modern sans-serif for body copy, titles, and navigation.

### 3.3 Tactile Button Mechanics
The 3D buttons mimic physical arcade push buttons:
- **Default State**: Elevated with an extruded bottom shadow (`box-shadow: 0 10px 0 0 #06006e`).
- **Active State (`:active`)**: Depresses downwards (`translateY(8px)`) while flattening the shadow (`box-shadow: 0 2px 0 0 #06006e`) for a satisfying click response.

### 3.4 Pixel Art Rendering
When rendering pixel art graphics (such as the cat mascot), always use:
```jsx
<img className="[image-rendering:pixelated]" ... />
```
This prevents browsers from applying bilinear anti-aliasing blur when scaling.

### 3.5 Navbar Theme Consistency
The global header ([Navbar.jsx](file:///mnt/e/Uni/catabloc/frontend/src/components/layout/Navbar.jsx)) is strictly anchored to the brand theme palette:
- **Background**: `#0D0D0D` with a subtle glowing bottom border using the brand theme blue (`border-b border-brand-blue/60 shadow-[0_4px_20px_rgba(12,2,221,0.25)]`).
- **Typography**: Pixel font (`Silkscreen`) for brand title and navigation links with brand blue hover glow (`hover:text-blue-400 hover:drop-shadow-[0_0_10px_rgba(12,2,221,0.8)]`).
- **Arcade CTA**: 3D extruded button with sharp corners (`rounded-xs`), solid black borders (`border-2 border-black`), and the brand blue theme color (`bg-brand-blue hover:bg-brand-blue-hover text-white shadow-[0_4px_0_#06006e]`).

---

## 4. Engineering Standards & Workflows

### 4.1 Development Scripts
**Frontend (`frontend/`)**:
```bash
npm run dev      # Start local development server
npm run build    # Compile production build with Vite
npm run lint     # Run ESLint validation
npm run preview  # Preview the production build
```

**Backend (`backend/`)**:
```bash
npm run start:dev     # Start NestJS in watch/development mode
npm run build         # Compile TypeScript build
npm run lint          # Run Oxlint validation
npm test              # Run Vitest unit tests
npm run test:e2e      # Run end-to-end tests
npx prisma generate   # Generate Prisma Client types
npx prisma db push    # Push schema changes to database
npx prisma studio     # Open Prisma Studio web GUI
```

### 4.2 Authentication, Dual-Token & Email Verification Architecture
The application pairs NestJS JWT authentication with strict frontend security (zero `localStorage` usage):
- **Token Security Strategy**:
  - **Access Token**: Short-lived (15 minutes), held strictly in-memory in React state (`AuthContext`). Never written to `localStorage` or `sessionStorage`.
  - **Refresh Token**: Long-lived (7 days), attached as an `httpOnly`, `SameSite: 'Lax'` cookie managed automatically by the browser across CORS requests (`credentials: 'include'`).
  - **Silent Refresh**: On frontend app boot, `AuthContext` calls `POST /auth/refresh` with `credentials: 'include'` to restore the in-memory access token without disk persistence.
- **Endpoints**:
  - `POST /auth/signup`: Accepts `{ email, username, password }`. Implements strict anti-enumeration: always returns a generic success message. If email is unverified, safely refreshes password, username, and OTP. If email is verified, sends an "account exists" security notice to the owner. Only exposes 409 if a public username collision occurs.
  - `POST /auth/verify-email`: Accepts `{ email, code }`. Verifies OTP, marks `isEmailVerified: true`, clears OTP code.
  - `POST /auth/resend-code`: Accepts `{ email }`. Generates fresh OTP and resends email (anti-enumeration resistant).
  - `POST /auth/signin`: Accepts `{ email, password }`. Validates credentials and strictly blocks unverified accounts with `403 Forbidden`. Sets `httpOnly` `refreshToken` cookie and returns `{ accessToken, user }`.
  - `POST /auth/refresh`: Reads `httpOnly` `refreshToken` cookie, verifies signature, rotates cookie, and returns fresh `{ accessToken, user }`.
  - `POST /auth/logout`: Clears the `httpOnly` `refreshToken` cookie.
  - `GET /auth/me`: Protected by `JwtAuthGuard`. Returns the authenticated user profile.
- **Rate Limiting**: Protected with `@nestjs/throttler` globally (20 requests/minute per IP) to guard against brute-force attacks and credential stuffing.
- **`UsersModule`**: Domain entity queries, user creation, unverified credential updates, and response sanitization.
- **`MailModule`**: Resend SDK integration, OTP generation, and account existence security notices.

### 4.3 Interactive API Documentation (Swagger)
The backend exposes full OpenAPI / Swagger documentation at `/api/docs`:
- **URL**: `http://localhost:3000/api/docs`
- **Security**: Includes JWT Bearer authentication scheme (`JWT-auth`). Developers can paste their JWT into Swagger UI to test authenticated endpoints like `GET /auth/me`.
- **Schemas**: Request DTOs and response payloads (`SignUpDto`, `SignInDto`, `VerifyEmailDto`, `UserProfileDto`, etc.) are decorated with `@ApiProperty` including descriptions and real-world examples.

### 4.4 Backend Observability (`@nestjs/observe`)
The backend is instrumented with `@nestjs/observe` for full request tracing, error fingerprinting, and runtime metrics without manual span wiring:
- **`observe.ts`**: Creates and exports `ObserveModule` and `ObserveInstrument`.
- **`app.module.ts`**: Registers `ObserveModule.forRoot(...)` reading `APP_KEY` and `APP_SECRET` from environment variables.
- **`main.ts`**: Boots `NestFactory.create` with `{ instrument: ObserveInstrument }`.

### 4.5 Game Engine & Teacher Level Creator
The backend features a deterministic 2D grid block coding game and Teacher Level Creator:
- **Specification Document**: [`docs/GAME_ELEMENTS.md`](file:///mnt/e/Uni/catabloc/docs/GAME_ELEMENTS.md) documents all grid entities, obstacles (`WALL`, `WATER`, `SPIKE`, `DOOR`, `PORTAL`, `ICE`), collectibles (`KEY`, `COIN`), and block commands (`MOVE_FORWARD`, `TURN_LEFT`, `TURN_RIGHT`, `JUMP`, `COLLECT`, `REPEAT`).
- **Prisma Schema**: Version-controlled migrations manage `Chapter`, `Level`, `UserLevelProgress`, and `LevelSubmission`.
- **Zero-Migration Extensibility**: Obstacles and collectibles are modeled as polymorphic JSON in `Level.mapLayout`.
- **RBAC Enforcement**: Teacher custom levels are guarded by `@Roles(Role.TEACHER, Role.ADMIN)` via `RolesGuard`.
- **Deterministic Simulation**: `SimulationEngine` runs pure TypeScript deterministic simulations, preventing client-side cheat submissions and returning `SimulationStepTrace[]` for step-by-step frontend animations.

### 4.6 Quality Assurance Checklist
Before concluding any task:
1. Ensure `npm run lint` exits with **0 errors and 0 warnings**.
2. Ensure `npm run build` succeeds without bundle or compilation warnings.
3. Ensure `npm test` runs with all tests passing.
4. Preserve all existing docstrings, prop descriptions, and comments.

---

## 5. Agent Collaboration & The `/grill-me` Protocol

When building new features or refactoring, agents should adopt the interactive `/grill-me` alignment flow:

1. **Understand First**: Interview the user down each branch of the design tree (Scope → Architecture → Styling → Interactivity).
2. **One Question at a Time**: Use the `ask_question` tool with clear, formatted choices and prefix your recommended answer with `(Recommended)`.
3. **Explore Before Asking**: Check the codebase first; do not ask questions that can be answered by viewing files or checking dependencies.
4. **Confirm Plan**: Provide a comprehensive bulleted summary before writing code.
5. **Verify**: Always build and lint the project before reporting back to the user.
