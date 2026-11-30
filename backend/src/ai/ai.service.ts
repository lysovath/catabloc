
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GeminiProvider } from './providers/gemini.provider.js';
import { GroqProvider } from './providers/groq.provider.js';
import { AiProvider } from './ai-provider.interface.js';
import { RequestHintDto } from './dto/request-hint.dto.js';
import { RequestChatDto } from './dto/request-chat.dto.js';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly configService: ConfigService,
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
   * Sanitizer to guard against leaking direct block codes or solution sequences.
   * If the LLM generates explicit block syntax like "MOVE_FORWARD, TURN_LEFT" or raw code blocks,
   * we sanitize it into safe, conceptual Socratic guidance.
   */
  private sanitizeOutput(rawHint: string): string {
    let cleaned = rawHint.trim();

    // Remove markdown code fences if generated
    cleaned = cleaned.replace(/```[a-z]*\n?([\s\S]*?)```/gi, '$1').trim();

    // Check for explicit consecutive block names
    const blockListRegex = /(MOVE_FORWARD|TURN_LEFT|TURN_RIGHT|JUMP|COLLECT|REPEAT|IF_ELSE|WHILE)(\s*[,;->]\s*(MOVE_FORWARD|TURN_LEFT|TURN_RIGHT|JUMP|COLLECT|REPEAT)){2,}/i;
    
    if (blockListRegex.test(cleaned)) {
      this.logger.warn('AI output contained raw block sequence leak! Scrubbing response.');
      return 'Take a look at your cat’s path! Count each step carefully from your start position to the goal, and check whether your turns are facing the open tiles. 🐾';
    }

    // Replace raw uppercase block names with friendly natural phrasing
    cleaned = cleaned
      .replace(/\bMOVE_FORWARD\b/g, 'step forward')
      .replace(/\bTURN_LEFT\b/g, 'turn left')
      .replace(/\bTURN_RIGHT\b/g, 'turn right')
      .replace(/\bREPEAT\b/g, 'repeat loop');

    return cleaned;
  }

  /**
   * Short-circuit guards — handle trivial cases deterministically
   * without wasting an API call, since LLMs cannot do spatial math reliably.
   */
  private getStaticHint(dto: RequestHintDto): string | null {
    const { startConfig, goalConfig, currentBlocks } = dto;

    // Guard: cat is already on the goal tile
    if (
      startConfig &&
      goalConfig &&
      startConfig.x === goalConfig.x &&
      startConfig.y === goalConfig.y
    ) {
      return "Meow! Your cat is already on the goal tile—you don't need any blocks for this one!";
    }

    // Guard: workspace is empty and no crash — give a direction nudge
    if (!currentBlocks || currentBlocks.length === 0) {
      if (startConfig && goalConfig) {
        const dx = goalConfig.x - startConfig.x;
        const dy = goalConfig.y - startConfig.y;
        const primaryDir =
          Math.abs(dx) >= Math.abs(dy)
            ? dx > 0 ? 'right' : 'left'
            : dy > 0 ? 'down' : 'up';
        return `Meow! The goal is to your ${primaryDir}—which block moves the cat that way?`;
      }
    }

    return null; // no short-circuit; let the LLM handle it
  }

  async getHint(dto: RequestHintDto): Promise<{ hint: string; provider: string; tier: number }> {
    const tier = Math.min(Math.max(dto.hintTier ?? 1, 1), 3);

    // Try deterministic short-circuit first (no API call needed)
    const staticHint = this.getStaticHint(dto);
    if (staticHint) {
      this.logger.log('Returning static hint (short-circuit guard triggered).');
      return { hint: staticHint, provider: 'static', tier };
    }

    const provider = this.getActiveProvider();

    const tierGuidance =
      tier === 1
        ? 'TIER 1 (THE NUDGE): Give a high-level spatial orientation clue (e.g., general direction of the goal or first step). Do NOT mention specific blocks, numbers, or crash hazards.'
        : tier === 2
        ? `TIER 2 (CONCEPTUAL CLUE): Connect their code to the Lesson Concept ("${dto.theoryText || 'the level goal'}"). Ask a reflective question about how to structure their blocks to solve it.`
        : 'TIER 3 (DIRECT LOGIC AUDIT): Pinpoint the exact bottleneck step, divergence, or crash tile. Ask what turn or action must happen right before that point.';

    const systemInstruction = `
You are the Catabloc Socratic AI Cat Tutor in a retro arcade puzzle game.

ABSOLUTE CONSTRAINTS:
1. HARD LIMIT: Exactly 1 or 2 sentences total. MAXIMUM 25 WORDS.
2. ZERO FLUFF. No pleasantries, no conversational filler, no praising ("You've got the right idea", "Great effort!").
3. NEVER reveal exact block names, sequences, or numbers.
4. TARGETED TIER BEHAVIOR:
   ${tierGuidance}
5. Example response format:
   "Meow! You hit water after the first move—which way should you turn before taking that second step?"
`.trim();

    const prompt = `
[Level Context]
Level: ${dto.levelTitle}
${dto.goalDescription ? `Goal: ${dto.goalDescription}` : ''}
${dto.theoryText ? `Lesson Concept: ${dto.theoryText}` : ''}
${dto.startConfig ? `Start: (${dto.startConfig.x}, ${dto.startConfig.y}), Facing: ${dto.startConfig.direction || 'EAST'}` : ''}
${dto.goalConfig ? `Target Goal: (${dto.goalConfig.x}, ${dto.goalConfig.y})` : ''}
${dto.obstacles && dto.obstacles.length > 0
  ? `Map Hazards: ${dto.obstacles.map(o => `${o.type}@(${o.x},${o.y})`).join(', ')}`
  : ''}

[Student State]
Hint Tier: ${tier} (1=Nudge, 2=Conceptual Clue, 3=Direct Logic Audit)
${dto.currentBlocks && dto.currentBlocks.length > 0 
  ? `Workspace Blocks (${dto.currentBlocks.length}): ${JSON.stringify(dto.currentBlocks)}` 
  : 'Workspace is EMPTY.'}
${tier >= 2 && dto.lastError ? `Simulation Crash: "${dto.lastError}"` : ''}

Give a 1 to 2 sentence precise Socratic hint (under 30 words) strictly obeying Tier ${tier}. No filler.
`.trim();

    try {
      const rawHint = await provider.generateText(prompt, {
        systemInstruction,
        temperature: 0.3,
        maxTokens: 100,
      });

      return {
        hint: this.sanitizeOutput(rawHint),
        provider: provider.name,
        tier,
      };
    } catch (error: any) {
      this.logger.error(`AI generation failed with provider [${provider.name}]: ${error.message}`);
      
      // Automatic fallback to alternative provider if available
      const fallbackProvider = provider.name === 'gemini' ? this.groqProvider : this.geminiProvider;
      this.logger.log(`Attempting fallback to provider [${fallbackProvider.name}]`);
      
      const rawHint = await fallbackProvider.generateText(prompt, {
        systemInstruction,
        temperature: 0.6,
        maxTokens: 250,
      });

      return {
        hint: this.sanitizeOutput(rawHint),
        provider: `${fallbackProvider.name} (fallback)`,
        tier,
      };
    }
  }

  /**
   * Conversational Socratic Chatbot (Modality 2)
   * Handles multi-turn dialogue with students asking questions about concepts,
   * debugging logic, and puzzle guidance without giving away solution code.
   */
  async chat(dto: RequestChatDto): Promise<{ reply: string; provider: string }> {
    const provider = this.getActiveProvider();

    // Keep the most recent 10 messages (sliding window) to prevent token bloat
    const recentMessages = (dto.messages || []).slice(-10);

    const gameContext = `
[Level Context]
Level: ${dto.levelTitle}
${dto.goalDescription ? `Goal: ${dto.goalDescription}` : ''}
${dto.theoryText ? `Lesson Concept: ${dto.theoryText}` : ''}
${dto.startConfig ? `Start: (${dto.startConfig.x}, ${dto.startConfig.y}), Facing: ${dto.startConfig.direction || 'EAST'}` : ''}
${dto.goalConfig ? `Target Goal: (${dto.goalConfig.x}, ${dto.goalConfig.y})` : ''}
${dto.obstacles && dto.obstacles.length > 0 ? `Map Hazards: ${dto.obstacles.map((o) => `${o.type}@(${o.x},${o.y})`).join(', ')}` : ''}

[Student Code State]
${dto.currentBlocks && dto.currentBlocks.length > 0 ? `Workspace Blocks: ${JSON.stringify(dto.currentBlocks)}` : 'Workspace is currently empty.'}
${dto.lastError ? `Last Crash: "${dto.lastError}"` : 'Simulation has not crashed.'}
`.trim();

    const systemInstruction = `
You are the Catabloc Socratic AI Cat Tutor, a friendly retro-arcade cat companion in an educational programming puzzle game.

PRIMARY ROLE:
Help students learn computational thinking through dialogue. You answer questions about "why" things happen, explain programming concepts with cat analogies, and help them debug their own code.

CONTEXT:
${gameContext}

STRICT PEDAGOGICAL & SAFETY RULES:
1. NEVER output or give away the solution block sequence (e.g., do not say "You should put MOVE_FORWARD then TURN_RIGHT").
2. Answer the student's question directly with an encouraging cat personality ("Meow! 🐾"), using friendly analogies (e.g. comparing loops to a cat chasing its tail a set number of times).
3. Always follow your explanation with a reflective, guided question prompting the student to think about their next move.
4. If the student asks for direct answers or code sequences, playfully decline in persona:
   "Meow! 🐾 A clever coding cat learns by exploring! Let's check: which way is the cat facing right now?"
5. If the student asks off-topic questions, gently steer them back to coding:
   "Meow! While that's fascinating, our cat robot has a fish to catch! What step should we examine next?"
6. LENGTH LIMIT: 2 to 4 sentences maximum. Keep it concise, friendly, and readable.
`.trim();

    try {
      const rawReply = await provider.generateChat(recentMessages, {
        systemInstruction,
        temperature: 0.6,
        maxTokens: 350,
      });

      return {
        reply: this.sanitizeOutput(rawReply),
        provider: provider.name,
      };
    } catch (error: any) {
      this.logger.error(`AI chat failed with provider [${provider.name}]: ${error.message}`);

      // Automatic fallback to alternative provider
      const fallbackProvider = provider.name === 'gemini' ? this.groqProvider : this.geminiProvider;
      this.logger.log(`Attempting chat fallback to provider [${fallbackProvider.name}]`);

      const rawReply = await fallbackProvider.generateChat(recentMessages, {
        systemInstruction,
        temperature: 0.6,
        maxTokens: 350,
      });

      return {
        reply: this.sanitizeOutput(rawReply),
        provider: `${fallbackProvider.name} (fallback)`,
      };
    }
  }
}
