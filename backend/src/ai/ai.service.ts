import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/index.js';
import { GeminiProvider } from './providers/gemini.provider.js';
import { GroqProvider } from './providers/groq.provider.js';
import { AiPromptOptions, AiProvider, ChatMessage } from './ai-provider.interface.js';
import { RequestHintDto } from './dto/request-hint.dto.js';
import { RequestChatDto } from './dto/request-chat.dto.js';

const MAX_STORED_CHAT_MESSAGES = 5;

export interface StoredChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  createdAt: Date;
}

interface GameContextInput {
  levelTitle: string;
  goalDescription?: string;
  theoryText?: string;
  startConfig?: { x: number; y: number; direction?: string };
  goalConfig?: { x: number; y: number };
  obstacles?: Array<{ type: string; x: number; y: number }>;
  currentBlocks?: any[];
  lastError?: string;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly geminiProvider: GeminiProvider,
    private readonly groqProvider: GroqProvider,
  ) {}

  private getActiveProvider(): AiProvider {
    const providerName = (
      this.configService.get<string>('AI_PROVIDER') ?? 'gemini'
    ).toLowerCase();

    if (providerName === 'groq') {
      return this.groqProvider;
    }
    return this.geminiProvider;
  }

  /**
   * Sanitizer to guard against leaking direct block syntax or solution sequences
   * while preserving the AI's dynamic problem-specific analysis.
   */
  private sanitizeOutput(rawReply: string): string {
    let cleaned = rawReply.trim();

    // Remove markdown code fences if generated
    cleaned = cleaned.replace(/```[a-z]*\n?([\s\S]*?)```/gi, '$1').trim();

    // Redact explicit multi-step raw block sequences inline without replacing the whole analysis
    const blockListRegex =
      /(MOVE_FORWARD|TURN_LEFT|TURN_RIGHT|JUMP|COLLECT|REPEAT|IF_ELSE|WHILE)(\s*[,;->]\s*(MOVE_FORWARD|TURN_LEFT|TURN_RIGHT|JUMP|COLLECT|REPEAT|IF_ELSE|WHILE)){2,}/gi;

    if (blockListRegex.test(cleaned)) {
      this.logger.warn('AI output contained raw block sequence leak! Redacting sequence inline.');
      cleaned = cleaned.replace(blockListRegex, 'a sequence of steps');
    }

    // Replace raw uppercase block names with friendly natural phrasing
    cleaned = cleaned
      .replace(/\bMOVE_FORWARD\b/g, 'step forward')
      .replace(/\bTURN_LEFT\b/g, 'turn left')
      .replace(/\bTURN_RIGHT\b/g, 'turn right')
      .replace(/\bJUMP\b/g, 'jump')
      .replace(/\bCOLLECT\b/g, 'collect')
      .replace(/\bREPEAT\b/g, 'repeat loop')
      .replace(/\bIF_ELSE\b/g, 'if-else check')
      .replace(/\bWHILE\b/g, 'while loop');

    return cleaned;
  }

  private buildGameContext(input: GameContextInput, includeLastError = true): string {
    const blocksLine =
      input.currentBlocks && input.currentBlocks.length > 0
        ? `Workspace Blocks (${input.currentBlocks.length}): ${JSON.stringify(input.currentBlocks)}`
        : 'Workspace Blocks: EMPTY (no blocks placed yet).';

    const errorLine =
      includeLastError && input.lastError
        ? `Last Simulation Crash: "${input.lastError}"`
        : 'Last Simulation Crash: None';

    return [
      '[Level Context]',
      `Level: ${input.levelTitle}`,
      input.goalDescription ? `Goal: ${input.goalDescription}` : '',
      input.theoryText ? `Lesson Concept: ${input.theoryText}` : '',
      input.startConfig
        ? `Start: (${input.startConfig.x}, ${input.startConfig.y}), Facing: ${input.startConfig.direction || 'EAST'}`
        : '',
      input.goalConfig ? `Target Goal: (${input.goalConfig.x}, ${input.goalConfig.y})` : '',
      input.obstacles && input.obstacles.length > 0
        ? `Map Hazards: ${input.obstacles.map((o) => `${o.type}@(${o.x},${o.y})`).join(', ')}`
        : 'Map Hazards: None',
      '',
      '[Student State]',
      blocksLine,
      errorLine,
    ]
      .filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''))
      .join('\n');
  }

  private async runWithFailover(
    actionLabel: string,
    executor: (provider: AiProvider, options: AiPromptOptions) => Promise<string>,
    options: AiPromptOptions,
  ): Promise<{ text: string; provider: string }> {
    const provider = this.getActiveProvider();

    try {
      const raw = await executor(provider, options);
      return {
        text: this.sanitizeOutput(raw),
        provider: provider.name,
      };
    } catch (error: any) {
      this.logger.error(`AI ${actionLabel} failed with provider [${provider.name}]: ${error.message}`);

      const fallbackProvider = provider.name === 'gemini' ? this.groqProvider : this.geminiProvider;
      this.logger.log(`Attempting ${actionLabel} fallback to provider [${fallbackProvider.name}]`);

      try {
        const raw = await executor(fallbackProvider, options);
        return {
          text: this.sanitizeOutput(raw),
          provider: `${fallbackProvider.name} (fallback)`,
        };
      } catch (fallbackError: any) {
        this.logger.error(
          `AI ${actionLabel} fallback failed with provider [${fallbackProvider.name}]: ${fallbackError.message}`,
        );
        throw new ServiceUnavailableException(
          'AI tutor providers are temporarily unavailable. Please try again shortly.',
        );
      }
    }
  }

  async getHint(dto: RequestHintDto): Promise<{ hint: string; provider: string; tier: number }> {
    const tier = Math.min(Math.max(dto.hintTier ?? 1, 1), 3);

    const tierGuidance =
      tier === 1
        ? 'TIER 1 (THE NUDGE): Analyze their current blocks (or empty workspace) relative to the start and goal. Give a subtle spatial/first-step nudge without naming specific blocks or exact coordinates.'
        : tier === 2
        ? `TIER 2 (CONCEPTUAL CLUE): Analyze their current blocks against the Lesson Concept ("${dto.theoryText || 'the level goal'}"). Ask one focused question connecting their placed blocks to the concept.`
        : 'TIER 3 (DIRECT LOGIC AUDIT): Trace their current blocks step-by-step against the map hazards and goal. Pinpoint the exact step or turn causing the problem and ask how to adjust it.';

    const systemInstruction = `
You are the Catabloc Socratic AI Cat Tutor in a retro arcade puzzle game.

ABSOLUTE CONSTRAINTS:
1. HARD LIMIT: 1 to 2 sentences total. MAXIMUM 25 WORDS.
2. ZERO FLUFF. No pleasantries or generic filler. Analyze the student's actual workspace blocks and map state.
3. NEVER reveal exact block sequences, enum names, or full solutions.
4. TARGETED TIER BEHAVIOR:
   ${tierGuidance}
`.trim();

    const prompt = `
${this.buildGameContext(dto, tier >= 2)}

Analyze the student's actual current blocks and level state, and give 1 precise Socratic hint (max 25 words) for Tier ${tier}.
`.trim();

    const result = await this.runWithFailover(
      'hint',
      (provider, options) => provider.generateText(prompt, options),
      {
        systemInstruction,
        temperature: 0.3,
        maxTokens: 120,
      },
    );

    return {
      hint: result.text,
      provider: result.provider,
      tier,
    };
  }

  /**
   * Fetch up to the 5 most recent chat messages for a student on a specific level,
   * ordered chronologically from oldest to newest for UI rendering.
   */
  async getChatHistory(userId: number, levelId: number): Promise<StoredChatMessage[]> {
    try {
      const rows = await this.prisma.aiChatMessage.findMany({
        where: { userId, levelId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: MAX_STORED_CHAT_MESSAGES,
        select: {
          id: true,
          role: true,
          content: true,
          createdAt: true,
        },
      });

      return rows.reverse().map((row) => ({
        id: row.id,
        role: row.role === 'assistant' ? 'assistant' : 'user',
        content: row.content,
        createdAt: row.createdAt,
      }));
    } catch (error: any) {
      this.logger.warn(
        `Could not load chat history for user=${userId}, level=${levelId}: ${error.message}`,
      );
      return [];
    }
  }

  /**
   * Clear stored chat messages for a student on a specific level.
   */
  async clearChatHistory(userId: number, levelId: number): Promise<{ deletedCount: number }> {
    try {
      const result = await this.prisma.aiChatMessage.deleteMany({
        where: { userId, levelId },
      });
      return { deletedCount: result.count };
    } catch (error: any) {
      this.logger.warn(
        `Could not clear chat history for user=${userId}, level=${levelId}: ${error.message}`,
      );
      return { deletedCount: 0 };
    }
  }

  /**
   * Persist the latest student prompt + AI reply and trim older records so
   * at most 5 messages remain stored per (userId, levelId).
   */
  private async saveChatTurn(
    userId: number,
    levelId: number,
    userContent: string,
    assistantContent: string,
  ): Promise<StoredChatMessage[] | undefined> {
    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.aiChatMessage.create({
          data: {
            userId,
            levelId,
            role: 'user',
            content: userContent,
          },
        });

        await tx.aiChatMessage.create({
          data: {
            userId,
            levelId,
            role: 'assistant',
            content: assistantContent,
          },
        });

        const overflow = await tx.aiChatMessage.findMany({
          where: { userId, levelId },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: MAX_STORED_CHAT_MESSAGES,
          select: { id: true },
        });

        if (overflow.length > 0) {
          await tx.aiChatMessage.deleteMany({
            where: {
              id: { in: overflow.map((m) => m.id) },
            },
          });
        }
      });

      return this.getChatHistory(userId, levelId);
    } catch (error: any) {
      // Do not fail the chat response if levelId does not exist in DB (e.g., ad-hoc test payloads)
      this.logger.warn(
        `Could not persist chat history for user=${userId}, level=${levelId}: ${error.message}`,
      );
      return undefined;
    }
  }

  /**
   * Conversational Socratic Chatbot (Modality 2)
   * Handles multi-turn dialogue with students asking questions about concepts,
   * debugging logic, and puzzle guidance without giving away solution code.
   */
  async chat(
    dto: RequestChatDto,
    userId?: number,
  ): Promise<{ reply: string; provider: string; history?: StoredChatMessage[] }> {
    const incomingMessages = dto.messages || [];

    // If logged in with a levelId and the client sent only the latest prompt,
    // prepend stored history so the AI retains recent context across page reloads.
    let conversationWindow: ChatMessage[] = incomingMessages.slice(-10);
    if (userId && dto.levelId && incomingMessages.length === 1) {
      const stored = await this.getChatHistory(userId, dto.levelId);
      const storedAsChat: ChatMessage[] = stored.map((m) => ({
        role: m.role,
        content: m.content,
      }));
      conversationWindow = [...storedAsChat, ...incomingMessages].slice(-10);
    }

    const gameContext = this.buildGameContext(dto, true);

    const systemInstruction = `
You are the Catabloc Socratic AI Cat Tutor, a friendly retro-arcade cat companion in an educational programming puzzle game.

PRIMARY ROLE:
Analyze the student's actual placed workspace blocks, map coordinates, hazards, and crash errors to answer their questions dynamically. Explain programming concepts with simple cat analogies and guide them to debug their own code.

CONTEXT:
${gameContext}

STRICT PEDAGOGICAL & SAFETY RULES:
1. ALWAYS base your analysis on the student's real current blocks, map coordinates, obstacles, and last crash above—never give generic or canned replies.
2. NEVER output or give away the solution block sequence or raw block enum names.
3. Keep a friendly, encouraging cat tutor persona ("Meow! 🐾") and end with a guiding question about their next step.
4. If the student asks for the exact answer/solution, playfully decline in your own words and redirect them to inspect a specific part of their current blocks or direction.
5. If the student asks off-topic questions, gently bring the focus back to their current puzzle and blocks.
6. LENGTH LIMIT: 2 to 4 sentences maximum. Keep it concise, natural, and readable.
`.trim();

    const result = await this.runWithFailover(
      'chat',
      (provider, options) => provider.generateChat(conversationWindow, options),
      {
        systemInstruction,
        temperature: 0.6,
        maxTokens: 350,
      },
    );

    let history: StoredChatMessage[] | undefined;
    if (userId && dto.levelId) {
      const latestUserMessage = [...incomingMessages]
        .reverse()
        .find((m) => m.role === 'user')?.content;

      if (latestUserMessage) {
        history = await this.saveChatTurn(userId, dto.levelId, latestUserMessage, result.text);
      }
    }

    return history
      ? { reply: result.text, provider: result.provider, history }
      : { reply: result.text, provider: result.provider };
  }
}
