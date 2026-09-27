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
│   │   └── schema.prisma         # Prisma schema (PostgreSQL datasource, Role enum, User model)
│   ├── src/
│   │   ├── prisma/               # Global Prisma database access
│   │   │   ├── prisma.service.ts # PrismaClient lifecycle hooks
│   │   │   ├── prisma.module.ts  # @Global() Prisma module
│   │   │   └── index.ts          # Barrel export
│   │   ├── app.controller.ts     # Root controller
│   │   ├── app.module.ts         # Root module with ObserveModule & PrismaModule
│   │   ├── app.service.ts        # Root service
│   │   ├── observe.ts            # @nestjs/observe module & instrumentation factory
│   │   └── main.ts               # Application entry point with ObserveInstrument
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
│   │   │   │   ├── Navbar.jsx    # Header with logo, links, and pill CTA
│   │   │   │   ├── Footer.jsx    # Multi-column footer & copyright bar
│   │   │   │   └── index.js
│   │   │   ├── ui/               # Atomic design primitives
│   │   │   │   ├── Button.jsx    # 3D retro arcade and pill buttons
│   │   │   │   ├── Input.jsx     # Retro pill input with bold label
│   │   │   │   ├── Modal.jsx     # Retro dialog with backdrop blur
│   │   │   │   ├── CatDialogue.jsx # Cat mascot with neo-brutalist speech tail
│   │   │   │   └── index.js
│   │   │   ├── sections/         # Feature blocks & sections
│   │   │   │   ├── HeroSection.jsx
│   │   │   │   └── index.js
│   │   │   └── index.js          # Main components barrel export
│   │   ├── pages/                # Route & page-level containers
│   │   │   ├── LandingPage.jsx   # Minimalist, full-height landing page
│   │   │   ├── SignUpPage.jsx    # Dedicated sign-up page matching mockup
│   │   │   ├── SignInPage.jsx    # Dedicated sign-in page matching mockup
│   │   │   └── index.js
│   │   ├── App.jsx               # Application root with React Router
│   │   ├── main.jsx              # Vite React entry point
│   │   └── index.css             # Tailwind v4 theme & button styles
│   ├── package.json
│   └── vite.config.js
└── AGENT.md                      # Agent & engineering handbook
```

### Application Routes

| Path | Component | Description |
|------|-----------|-------------|
| `/` | `LandingPage` | Minimal hero page with top Navbar, centered CTA, and Footer |
| `/signup` | `SignUpPage` | Neo-brutalist card, cat speech bubble, 4 pill inputs, and peeking cat mascot |
| `/signin` | `SignInPage` | Neo-brutalist card, cat speech bubble, 2 pill inputs (Email, Password) |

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

### 4.2 Backend Observability (`@nestjs/observe`)
The backend is instrumented with `@nestjs/observe` for full request tracing, error fingerprinting, and runtime metrics without manual span wiring:
- **`observe.ts`**: Creates and exports `ObserveModule` and `ObserveInstrument`.
- **`app.module.ts`**: Registers `ObserveModule.forRoot(...)` reading `APP_KEY` and `APP_SECRET` from environment variables.
- **`main.ts`**: Boots `NestFactory.create` with `{ instrument: ObserveInstrument }`.

### 4.3 Quality Assurance Checklist
Before concluding any task:
1. Ensure `npm run lint` exits with **0 errors**.
2. Ensure `npm run build` succeeds without bundle or compilation warnings.
3. Preserve all existing docstrings, prop descriptions, and comments.

---

## 5. Agent Collaboration & The `/grill-me` Protocol

When building new features or refactoring, agents should adopt the interactive `/grill-me` alignment flow:

1. **Understand First**: Interview the user down each branch of the design tree (Scope → Architecture → Styling → Interactivity).
2. **One Question at a Time**: Use the `ask_question` tool with clear, formatted choices and prefix your recommended answer with `(Recommended)`.
3. **Explore Before Asking**: Check the codebase first; do not ask questions that can be answered by viewing files or checking dependencies.
4. **Confirm Plan**: Provide a comprehensive bulleted summary before writing code.
5. **Verify**: Always build and lint the project before reporting back to the user.
