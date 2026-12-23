
# Catabloc AI Architecture Specification: Dual-Assistant Design

> **Version:** 1.1  
> **Status:** Architecture Approved  
> **Target Audience:** Development Team, Project Advisors, Educators  

---

## 1. The Two AI Modalities

In Catabloc, students interact with AI through **two distinct, complementary systems**:

```text
+--------------------------------------------------------------+
|                     STUDENT IN-GAME UI                       |
|                                                              |
|   [?] One-Click Hint Button        💬 Socratic Chat Drawer   |
+---------------+-------------------------------+--------------+
                |                               |
                v                               v
    +-----------------------+       +-----------------------+
    |  MODALITY 1:          |       |  MODALITY 2:          |
    |  One-Click AI Hint    |       |  Interactive Chatbot  |
    +-----------------------+       +-----------------------+
    | - Quick unblock       |       | - Multi-turn dialogue |
    | - Progressive clues   |       | - Concept explanation |
    | - No typing needed    |       | - Q&A on 'why' & 'how'|
    | - Endpoint: /ai/hint  |       | - Endpoint: /ai/chat  |
    +-----------+-----------+       +-----------+-----------+
                |                               |
                +---------------+---------------+
                                |
                                v
               +---------------------------------+
               |     SHARED BACKEND ENGINE       |
               | - Gemini / Groq with failover   |
               | - Socratic tutor constraints    |
               | - Zero direct code giveaways    |
               +---------------------------------+
```

| Dimension | 1. One-Click AI Hint Button (`/ai/hint`) | 2. Conversational AI Chatbot (`/ai/chat`) |
| :--- | :--- | :--- |
| **Trigger** | Clicking the `[?] Hint` button on the level HUD | Typing in the sliding chat drawer / messenger widget |
| **Input** | Pure game state (current workspace blocks, level theory, test runs) | Student's natural question + message history + game state |
| **Interaction Model** | Single-shot, progressive (1 $\to$ 2 $\to$ 3 tiers) | Multi-turn continuous conversation (dialogue memory) |
| **Primary Purpose** | Fast unblocking without breaking puzzle flow | Deep concept explanation, Q&A, algorithmic reasoning |
| **Response Format** | Concise bite-sized hint (1-2 sentences) | Conversational responses, analogies, diagnostic questions |
| **Cost / Tokens** | Very low (~100-150 output tokens) | Moderate (~200-300 output tokens per turn) |

---

## 2. Modality 1: The One-Click AI Hint Button

### 2.1 Behavior & Progressive Hint Ladder (Scaffolded Learning)
When a student is stuck and clicks the **Hint Button**, they do not have to write anything. The platform gathers their code and returns a tiered clue based on how many times they have requested help on the current level.

This follows the pedagogical concept of **Scaffolded Learning** (Vygotsky's Zone of Proximal Development): start with minimal intervention to encourage independent problem-solving, and gradually increase specificity only if the student remains stuck.

```
       [ Click 1: The Nudge ]
                 │
                 ▼ (still stuck after 10s cooldown)
     [ Click 2: Conceptual Clue ]
                 │
                 ▼ (still stuck after 10s cooldown)
    [ Click 3: Direct Logic Audit ]
```

#### Detailed Breakdown of Hint Tiers:

| Tier | Trigger | Pedagogical Purpose | Allowed Information | Strict Boundaries | Example Hint |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Tier 1: The Nudge** | 1st click on level | Spatial orientation & first-step awareness | General direction of the goal (left/right/up/down), missing initial action, or general orientation | **NEVER** mention specific block types, numbers, loops, or exact coordinates | *"Meow! The goal fish is located below your cat—which direction should you face first?"* |
| **Tier 2: Conceptual Clue** | 2nd click on level | Connects stuck state to the level's theory / concept | References the lesson concept (e.g., loops, conditionals) and asks a reflection question comparing current blocks to the map | **NEVER** give the loop iteration count, condition block names, or code sequence | *"Remember, a Repeat loop does the work for you! How many steps are there between you and the turn?"* |
| **Tier 3: Direct Logic Audit** | 3rd click on level (Final) | Pinpoints the exact faulty step without solving it | Identifies the specific step index or tile where the logic diverges from the intended path or where the simulation failed | **NEVER** write or provide the replacement block or full solution sequence | *"Your cat turns right at step 3, but the open path continues straight from there."* |

#### Reset & Quota Rules:
- **Maximum 3 Hints Per Attempt:** Students are granted a maximum of **3 hints per attempt** (one for each tier: Nudge $\to$ Concept $\to$ Logic Audit). Once all 3 are used, the button enters the disabled state `NO HINTS LEFT (3/3)`.
- **Hints Reset on Replay/Reset:** When a student loses and clicks **Replay** or hits the **Reset** button, all 3 hints are restored. This ensures struggling students always have access to scaffolded help on each fresh attempt.
- **Level Switching:** Navigating to a different level also resets the counter to **0/3 used**.
- **Stale Error Clearing:** If a student encountered a crash (`lastError`) in a previous run and then resets, `lastError` must be cleared so the AI does not fixate on old hazards.
- **Cooldown:** A 10-second anti-spam timer prevents students from rapidly mashing the button to exhaust their hints.

#### Dynamic Real-Time Analysis:
All hint requests (`POST /ai/hint`) and chat requests (`POST /ai/chat`) are evaluated dynamically by the AI model against the student's actual `currentBlocks`, start/goal coordinates, map `obstacles`, and `lastError`—with zero static or canned short-circuit replies.

### 2.2 Endpoint Specification (`POST /ai/hint`)

```json
// Request
{
  "levelTitle": "Level 1: The Loop Highway",
  "goalDescription": "Guide the cat to reach the fish tile",
  "theoryText": "Loops allow code to repeat actions without duplicating blocks.",
  "startConfig": { "x": 1, "y": 0, "direction": "NORTH" },
  "goalConfig": { "x": 4, "y": 2 },
  "currentBlocks": ["MOVE_FORWARD", "REPEAT(2, [MOVE_FORWARD])"],
  "lastError": "Walked into WATER at (2, 3)",
  "obstacles": [
    { "type": "WATER", "x": 2, "y": 3 },
    { "type": "SPIKE", "x": 3, "y": 1 }
  ],
  "hintTier": 1
}

// Response (HTTP 200 OK)
{
  "hint": "Meow! You hit water after the first move—which way should you turn before taking that second step?",
  "tier": 1,
  "provider": "gemini"
}
```

---

## 3. Modality 2: The Conversational AI Chatbot

### 3.1 Role & Experience
The **Chatbot** is an in-game companion (the Cat Mascot) accessible via a chat drawer or collapsible bubble. 

Students can ask anything in natural language:
- *"Why did my loop get stuck?"*
- *"What does a conditional do again?"*
- *"Can you explain what an algorithm is in simple words?"*
- *"How can I solve this in fewer blocks to get 3 stars?"*

The chatbot maintains **conversation history** (`messages: [{ role, content }]`) so the student can ask follow-up questions naturally.

### 3.2 Endpoint Specification (`POST /ai/chat`, `GET /ai/chat/history/:levelId`, `DELETE /ai/chat/history/:levelId`)

- **Rolling 5-Message History:** When an authenticated student includes `levelId`, the backend persists each exchange in PostgreSQL (`AiChatMessage`) and automatically trims older entries so only the **5 most recent messages** per student per level remain stored.
- **Restore & Clear:** `GET /ai/chat/history/:levelId` restores those saved messages (oldest to newest) so students can view their previous conversation, and `DELETE /ai/chat/history/:levelId` clears them.

```json
// POST /ai/chat Request
{
  "levelId": 1,
  "levelTitle": "Level 2: The Spike Maze",
  "theoryText": "Conditionals check conditions before acting.",
  "currentBlocks": ["MOVE_FORWARD", "IF_WALL_AHEAD(TURN_RIGHT)"],
  "messages": [
    { "role": "user", "content": "I keep bumping into the wall." }
  ]
}

// POST /ai/chat Response (when authenticated with levelId, includes updated 5-message history)
{
  "reply": "Meow! 🐾 Let's trace when your cat checks for the wall—does that check happen before or after moving forward?",
  "provider": "gemini",
  "history": [
    { "id": 1, "role": "user", "content": "I keep bumping into the wall.", "createdAt": "2026-12-06T05:30:00.000Z" },
    { "id": 2, "role": "assistant", "content": "Meow! 🐾 Let's trace when your cat checks for the wall—does that check happen before or after moving forward?", "createdAt": "2026-12-06T05:30:01.000Z" }
  ]
}
```

---

## 4. Shared Backend Architecture & Providers

Both the **Hint Engine** and the **Conversational Chatbot** share the same robust backend infrastructure:
- **Dual Providers with Auto-Failover:** Primary **Google Gemini** (`gemini-3.1-flash-lite`) with automatic switchover to **Groq** (`openai/gpt-oss-120b`) if traffic spikes.
- **Socratic Persona Enforcement:** Both modalities enforce the rule: **Never write the solution code for the student**.
- **Rate-Limiting:** Guarded by NestJS `ThrottlerGuard` to prevent spam.

---

## 5. File & Folder Architecture Reference

This section details all files, folders, and integration points created and configured for the CATABLOC AI Assistant system.

```
catabloc/
├── docs/
│   └── AI_ASSISTANT.md                 # Complete AI system specification and architecture guide
├── backend/
│   ├── .env.example                    # Documents AI provider API keys & configuration
│   └── src/
│       ├── app.module.ts               # Root NestJS module importing and registering AiModule
│       └── ai/                         # Complete AI Assistant Backend Module
│           ├── index.ts                # Barrel export for clean cross-module imports
│           ├── ai.module.ts            # NestJS module bundling controller, service, & providers
│           ├── ai.controller.ts        # REST API endpoints (POST /ai/hint & POST /ai/chat) & Swagger documentation
│           ├── ai.service.ts           # Core AI orchestrator: hint ladder, chat engine, failover & sanitizer
│           ├── ai-provider.interface.ts# Common abstract contract for AI LLM providers (text & chat)
│           ├── dto/
│           │   ├── request-hint.dto.ts # Request validation schemas & constraints for Hint Button
│           │   └── request-chat.dto.ts # Request validation schemas for Conversational Chatbot
│           └── providers/
│               ├── gemini.provider.ts  # Primary Google Gemini LLM provider implementation
│               └── groq.provider.ts    # Secondary Groq LLM fallback provider implementation
└── frontend/
    └── src/
        ├── components/
        │   └── game/
        │       ├── index.js            # Barrel export exposing HintButton to game views
        │       └── HintButton.jsx      # Interactive Socratic hint button, cooldown, & speech bubble
        └── pages/
            └── GamePage.jsx            # Game arena view mounting HintButton in Mission Objectives
```

### 5.1 Backend Files (`backend/`)

| File / Folder | Role & Responsibility |
| :--- | :--- |
| [`src/ai/ai.module.ts`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/src/ai/ai.module.ts) | **NestJS Module Definition:** Bundles the `AiController`, `AiService`, and both provider implementations (`GeminiProvider`, `GroqProvider`) into an injectable, encapsulated module. Exports `AiService` for use by other modules if needed. |
| [`src/ai/ai.controller.ts`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/src/ai/ai.controller.ts) | **HTTP REST API Controller:** Exposes `POST /ai/hint`, `POST /ai/chat`, `GET /ai/chat/history/:levelId`, and `DELETE /ai/chat/history/:levelId` with HTTP 200 OK status, Swagger OpenAPI metadata, and optional/required JWT auth guards. |
| [`src/ai/ai.service.ts`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/src/ai/ai.service.ts) | **Core Orchestrator & Business Logic:** <br>• **Dynamic Game Context Builder (`buildGameContext`):** Formats level metadata, coordinates, hazards, placed `currentBlocks`, and `lastError` for real-time AI analysis.<br>• **Tiered Prompt Assembly:** Constructs the Socratic prompt tailored to Tier 1 (Nudge), Tier 2 (Concept), or Tier 3 (Logic Audit).<br>• **Conversational Chat Engine & History (`chat`, `getChatHistory`, `clearChatHistory`, `saveChatTurn`):** Manages multi-turn dialogue with PostgreSQL persistence trimmed to the 5 most recent messages per student and level.<br>• **Automatic Failover (`runWithFailover`):** Tries primary provider first; cascades to secondary fallback upon rate-limit or outage.<br>• **Output Sanitizer (`sanitizeOutput`):** Redacts consecutive raw block sequences inline and converts raw block enums into natural phrasing while keeping the AI's dynamic problem analysis intact. |
| [`src/ai/ai-provider.interface.ts`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/src/ai/ai-provider.interface.ts) | **Provider Abstraction Contract:** Defines the `AiProvider` interface with `name`, `generateText(prompt, options)`, and `generateChat(messages, options)`. Decouples AI business logic from vendor SDKs, allowing providers to be swapped or added without modifying core service code. |
| [`src/ai/providers/gemini.provider.ts`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/src/ai/providers/gemini.provider.ts) | **Google Gemini Adapter:** Implements `AiProvider` using `@google/genai`. Configured to run `gemini-3.1-flash-lite` with safety settings for rapid, deterministic hint and conversational chat generation. |
| [`src/ai/providers/groq.provider.ts`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/src/ai/providers/groq.provider.ts) | **Groq Fallback Adapter:** Implements `AiProvider` using the official `groq-sdk` with `openai/gpt-oss-120b`. Acts as an ultra-fast failover provider for hints and chat if Gemini exceeds free tier quotas or faces downtime. |
| [`src/ai/dto/request-hint.dto.ts`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/src/ai/dto/request-hint.dto.ts) | **Input Validation (Hint Engine):** Enforces strict payload typing using `class-validator` and `class-transformer`. Validates level title, goal, start/goal coordinates, workspace blocks, crash error strings, map hazard arrays (`obstacles`), and hint tiers (`hintTier: 1-3`). |
| [`src/ai/dto/request-chat.dto.ts`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/src/ai/dto/request-chat.dto.ts) | **Input Validation (Chat Engine):** Validates optional `levelId`, multi-turn message history (`messages: [{ role, content }]`), active level metadata, placed blocks, crash errors, and map obstacles for the conversational cat mascot. |
| [`prisma/schema.prisma`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/prisma/schema.prisma) | **Database Schema (`AiChatMessage`):** Stores per-student, per-level chat messages (`userId`, `levelId`, `role`, `content`, `createdAt`) trimmed to the latest 5 messages. |
| [`src/ai/index.ts`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/src/ai/index.ts) | **Barrel Export File:** Provides a clean single-entry import path (`import { AiModule } from './ai'`) for `app.module.ts`. |
| [`src/app.module.ts`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/src/app.module.ts) | **Application Root Module:** Registers `AiModule` alongside existing application modules (`AuthModule`, `LevelsModule`, `UsersModule`). |
| [`.env.example`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/.env.example) | **Environment Configuration Template:** Documents required keys (`GEMINI_API_KEY`, `GROQ_API_KEY`, `AI_PROVIDER`) without exposing real credentials. |

---

### 5.2 Frontend Files (`frontend/`)

| File / Folder | Role & Responsibility |
| :--- | :--- |
| [`src/components/game/HintButton.jsx`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/frontend/src/components/game/HintButton.jsx) | **Interactive Socratic Hint UI Component:** <br>• **3-Hint Quota:** Grants 3 hints per attempt, advancing through Tier 1 (Nudge) $\to$ Tier 2 (Concept) $\to$ Tier 3 (Logic Audit), and disables upon exhaustion.<br>• **Anti-Spam Cooldown:** Enforces a 10-second countdown timer between requests.<br>• **Cat Tutor Dialogue Bubble:** Displays the AI clue with a tier badge and dismiss action.<br>• **State Reset Lifecycle:** Automatically resets hints when switching levels or when replaying/resetting after simulation failure. |
| [`src/components/game/index.js`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/frontend/src/components/game/index.js) | **Game Component Barrel Export:** Exports `HintButton` so it can be cleanly imported alongside `GameGrid`, `GameHUD`, and `BlockWorkspace`. |
| [`src/pages/GamePage.jsx`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/frontend/src/pages/GamePage.jsx) | **Interactive Arena Page:** Mounts `HintButton` inside the Mission Objectives panel, feeding it the current level data, placed workspace blocks, simulation error messages, and simulation lifecycle states. |

---

## 6. Reliability Incidents, Root Causes & Fixes (Changelog)

This section records real runtime issues discovered during testing and why the backend architecture was updated to address them (appended without replacing earlier sections).

### 6.1 Incident: Hint & Chat Failing with HTTP `500` ("The cat tutor is taking a quick nap!")

- **Observed Error:**
  - Frontend `HintButton.jsx` displayed `"The cat tutor is taking a quick nap! Try again in a moment."` because `POST /ai/hint` returned `500 Internal Server Error`.
- **Root Cause:**
  1. **Single Gemini Model Bottleneck:** `GeminiProvider` only called `gemini-3.1-flash-lite`, which temporarily returned `503 UNAVAILABLE` (*"This model is currently experiencing high demand"*).
  2. **Expired Fallback Key:** `AiService` automatically failed over to `GroqProvider`, which rejected the request with `401 Invalid API Key` (`expired_api_key`).
  3. **Unhandled Fallback Exception:** Because `runWithFailover` did not catch an error thrown by the fallback provider, NestJS returned an unhandled `500 Internal Server Error`.
- **Why & What Was Changed:**
  1. **Within-Provider Model Fallback ([`gemini.provider.ts`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/src/ai/providers/gemini.provider.ts)):** Replaced the single `modelName` with `modelCandidates` (`['gemini-3.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-3.1-flash-lite']`) inside `generateWithModelFallback()`. If one Gemini flash-lite model hits a `503` spike or `404`, both `generateText` and `generateChat` immediately try the next candidate before triggering Groq failover.
  2. **Explicit `503` Error Handling ([`ai.service.ts`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/src/ai/ai.service.ts)):** Wrapped the fallback call inside `runWithFailover` so that if both Gemini and Groq fail, the API logs both errors clearly and throws a controlled `ServiceUnavailableException` (HTTP `503`) instead of an unhandled `500`.
  3. **API Key Maintenance:** Regenerate `GROQ_API_KEY` in `backend/.env` when expired so cross-provider failover remains active.

### 6.2 Incident: `EPERM` Error When Running `npx prisma generate` on Windows

- **Observed Error:**
  - `EPERM: operation not permitted, rename '...query_engine-windows.dll.node.tmp...' -> '...query_engine-windows.dll.node'` after adding `AiChatMessage` to `schema.prisma`.
- **Root Cause:**
  - On Windows, an already-running backend `node.exe` server process (such as `npm run start` or `npm run start:dev` in another terminal) keeps `query_engine-windows.dll.node` open and prevents Prisma from overwriting it.
- **Resolution:**
  - Stop all running backend `node.exe` processes first (while keeping the frontend Vite server running if needed), run `npx prisma generate` from `backend/`, and then restart `npm run start:dev`.

### 6.3 Update: Concise Human Tutor Tone, Game Flow Knowledge & Suggested Starter Messages

- **Changes Made:**
  1. **Concise Human Tutor Persona ([`ai.service.ts`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/src/ai/ai.service.ts)):** Removed `"Meow!"` and cat roleplay from both `POST /ai/hint` and `POST /ai/chat` prompts, added a roleplay-prefix/emoji guard to `sanitizeOutput()`, and tightened output length so replies stay short and directly useful.
  2. **Game Flow & Element Knowledge ([`ai.service.ts`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/src/ai/ai.service.ts)):** Added Catabloc game flow (`Toolbox -> Workspace -> Run / Step / Reset -> Goal`, par stars/XP), block descriptions (`Step Forward`, `Turn`, `Jump`, `Repeat`, `While`, `If / If-Else`), map elements (`Walls`, `Water`, `Spikes`, `Ice`, `Keys/Doors`, `Collectibles`, `Goal`), and chatbot capability rules to the system instruction so the chatbot can explain how everything works and what it is for.
  3. **Suggested Starter Messages (Max 3) ([`ai.controller.ts`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/src/ai/ai.controller.ts)):**
     - Added public endpoint `GET /ai/chat/suggestions` returning `{ suggestions: string[] }` (max 3 items) for both guests and logged-in users:
       1. `"What can you help me with?"`
       2. `"How do the blocks and game flow work?"`
       3. `"Check my current blocks"`
     - Also included `suggestions` in the `GET /ai/chat/history/:levelId` response so the frontend can render the ready-to-click starter chips with zero extra requests when loading history.
