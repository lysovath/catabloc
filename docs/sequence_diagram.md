# CATABLOC AI Assistant: Sequence Diagrams

> **Scope:** Backend AI module (`backend/src/ai/`)
> **Author:** Oeng Chheangsing (AI Assistant)
> **Related doc:** [AI_ASSISTANT.md](./AI_ASSISTANT.md)

This file shows the request flow for each AI feature. Every response is generated live by the AI from the student's real blocks, map state and crash error. Nothing is a static reply.

---

## 1. Hint Button (`POST /ai/hint`)

The student clicks the hint button. The backend builds the game context, asks the AI for a hint at the requested tier (1 = Nudge, 2 = Concept, 3 = Logic Audit), cleans the output and returns it.

```mermaid
sequenceDiagram
    autonumber
    actor S as Student
    participant FE as Frontend (HintButton)
    participant C as AiController
    participant V as ValidationPipe (DTO)
    participant SV as AiService
    participant G as GeminiProvider
    participant Q as GroqProvider

    S->>FE: Click HINT (tier 1, 2 or 3)
    FE->>C: POST /ai/hint {levelTitle, currentBlocks, startConfig, goalConfig, obstacles, lastError, hintTier}
    C->>V: Validate RequestHintDto
    alt invalid payload
        V-->>FE: 400 Bad Request
    else valid
        V->>SV: getHint(dto)
        SV->>SV: Clamp tier (1-3), build game context and tier prompt
        SV->>G: generateText(prompt, systemInstruction)
        loop Try model candidates until one succeeds
            G->>G: gemini-3.5-flash-lite, gemini-flash-lite-latest, gemini-3.1-flash-lite
        end
        alt Gemini succeeds
            G-->>SV: raw hint
        else all Gemini models fail (503/404)
            SV->>Q: generateText(prompt) [fallback]
            alt Groq succeeds
                Q-->>SV: raw hint
            else Groq fails (e.g. expired key)
                SV-->>FE: 503 Service Unavailable
            end
        end
        SV->>SV: sanitizeOutput (strip code fences, redact block sequences)
        SV-->>C: {hint, provider, tier}
        C-->>FE: 200 OK
        FE-->>S: Show cat tutor bubble (Tier X/3), start 10s cooldown
    end
```

**Key points**
- Max 3 hints per attempt. They reset on replay or reset (handled in the frontend).
- If every provider fails, the API returns `503` and the frontend shows "The cat tutor is taking a quick nap!"

---

## 2. Chatbot (`POST /ai/chat`) with 5-Message History

The student asks a question. If they are logged in and send a `levelId`, the backend loads their saved history, replies, saves the new exchange and keeps only the latest 5 messages.

```mermaid
sequenceDiagram
    autonumber
    actor S as Student
    participant FE as Frontend (Chat UI)
    participant C as AiController
    participant J as OptionalJwtAuthGuard
    participant SV as AiService
    participant DB as PostgreSQL (ai_chat_messages)
    participant P as Gemini / Groq Provider

    S->>FE: Type a question
    FE->>C: POST /ai/chat {levelId, messages, currentBlocks, lastError, ...} (+ Bearer token if logged in)
    C->>J: Check JWT (optional)
    J-->>C: user or null
    C->>SV: chat(dto, userId)

    opt Logged in + levelId + only 1 message sent
        SV->>DB: getChatHistory(userId, levelId) (latest 5)
        DB-->>SV: stored messages
        SV->>SV: Prepend stored history, keep last 10
    end

    SV->>SV: buildGameContext + Socratic cat system prompt
    SV->>P: generateChat(messages, systemInstruction)
    Note over SV,P: Same failover as the hint: Gemini models, then Groq, then 503
    P-->>SV: raw reply
    SV->>SV: sanitizeOutput

    opt Logged in + levelId
        SV->>DB: Transaction: insert user msg + AI reply
        SV->>DB: Delete rows beyond the newest 5
        SV->>DB: getChatHistory (latest 5)
        DB-->>SV: history
    end

    SV-->>C: {reply, provider, history?}
    C-->>FE: 200 OK
    FE-->>S: Show reply (and restored history)
```

**Key points**
- Guests can still chat. Their messages are just not saved.
- If saving fails (for example an unknown `levelId`), the reply is still returned and a warning is logged.

---

## 3. View and Clear Chat History

Logged-in students can reload their last 5 messages for a level or clear them.

```mermaid
sequenceDiagram
    autonumber
    actor S as Student
    participant FE as Frontend
    participant C as AiController
    participant J as JwtAuthGuard
    participant SV as AiService
    participant DB as PostgreSQL

    S->>FE: Open chat on a level
    FE->>C: GET /ai/chat/history/:levelId (Bearer token)
    C->>J: Verify JWT
    alt not logged in
        J-->>FE: 401 Unauthorized
    else valid
        J->>SV: getChatHistory(user.id, levelId)
        SV->>DB: SELECT latest 5 (ORDER BY createdAt DESC, reversed)
        DB-->>SV: rows
        SV-->>FE: {levelId, messages[oldest to newest]}
    end

    S->>FE: Clear chat
    FE->>C: DELETE /ai/chat/history/:levelId
    C->>SV: clearChatHistory(user.id, levelId)
    SV->>DB: DELETE WHERE userId, levelId
    SV-->>FE: {levelId, deletedCount}
```

---

## 4. Provider Failover Detail

This is the shared failover logic (`runWithFailover` in `ai.service.ts` and `generateWithModelFallback` in `gemini.provider.ts`) used by both the hint and the chat.

```mermaid
sequenceDiagram
    autonumber
    participant SV as AiService (runWithFailover)
    participant G as GeminiProvider
    participant Q as GroqProvider

    SV->>G: Request (primary, from AI_PROVIDER env)
    G->>G: Try gemini-3.5-flash-lite
    alt success
        G-->>SV: text
    else 503 / 404
        G->>G: Try gemini-flash-lite-latest
        alt success
            G-->>SV: text
        else fails
            G->>G: Try gemini-3.1-flash-lite
            alt success
                G-->>SV: text
            else all models fail
                G-->>SV: throw error
                SV->>Q: Retry with fallback provider
                alt success
                    Q-->>SV: text (provider = "groq (fallback)")
                else fails
                    SV->>SV: Log both errors
                    SV-->>SV: throw 503 ServiceUnavailableException
                end
            end
        end
    end
```
