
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

#### Deterministic Short-Circuit Guards (Zero API Cost):
Before making an external LLM request, the backend checks deterministic edge cases:
1. **Already at Goal (`start == goal`):** Returns *"Meow! Your cat is already on the goal tile—you don't need any blocks for this one!"* immediately (`provider: "static"`).
2. **Empty Workspace:** Calculates the primary cardinal delta to the goal mathematically and returns a directional nudge without consuming token quota.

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

### 3.2 Endpoint Specification (`POST /ai/chat`)

```json
// Request
{
  "levelTitle": "Level 2: The Spike Maze",
  "theoryText": "Conditionals check conditions before acting.",
  "currentBlocks": ["MOVE_FORWARD", "IF_WALL_AHEAD(TURN_RIGHT)"],
  "messages": [
    { "role": "user", "content": "I keep bumping into the wall." },
    { "role": "assistant", "content": "Meow! 🐾 Let's look at your blocks. You have an IF check, but when does your cat actually check it?" },
    { "role": "user", "content": "Before taking the second step?" }
  ]
}

// Response
{
  "reply": "Exactly! If the check happens after two moves, what tile is right in front of the cat at that moment?",
  "provider": "gemini"
}
```

---

## 4. Shared Backend Architecture & Providers

Both the **Hint Engine** and the **Conversational Chatbot** share the same robust backend infrastructure:
- **Dual Providers with Auto-Failover:** Primary **Google Gemini** (`gemini-3.1-flash-lite`) with automatic switchover to **Groq** (`openai/gpt-oss-120b`) if traffic spikes.
- **Socratic Persona Enforcement:** Both modalities enforce the rule: **Never write the solution code for the student**.
- **Rate-Limiting:** Guarded by NestJS `ThrottlerGuard` to prevent spam.

---

## 5. Codebase Directory Reference

- AI Interfaces: [`backend/src/ai/ai-provider.interface.ts`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/src/ai/ai-provider.interface.ts)
- Gemini Provider: [`backend/src/ai/providers/gemini.provider.ts`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/src/ai/providers/gemini.provider.ts)
- Groq Provider: [`backend/src/ai/providers/groq.provider.ts`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/src/ai/providers/groq.provider.ts)
- AI Service: [`backend/src/ai/ai.service.ts`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/src/ai/ai.service.ts)
- Controller: [`backend/src/ai/ai.controller.ts`](file:///C:/Users/ROG%20Zephyrus/Desktop/CATABLOC/catabloc/backend/src/ai/ai.controller.ts)
