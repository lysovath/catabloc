import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';
import { AiPromptOptions, AiProvider, ChatMessage } from '../ai-provider.interface.js';

@Injectable()
export class GeminiProvider implements AiProvider {
  readonly name = 'gemini';
  private readonly logger = new Logger(GeminiProvider.name);
  private readonly ai: GoogleGenAI | null = null;
  private readonly modelCandidates = [
    'gemini-3.5-flash-lite',
    'gemini-flash-lite-latest',
    'gemini-3.1-flash-lite',
  ];

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    if (apiKey) {
      this.ai = new GoogleGenAI({ apiKey });
    } else {
      this.logger.warn('GEMINI_API_KEY is not defined in configuration');
    }
  }

  private async generateWithModelFallback(
    contents: any,
    options?: AiPromptOptions,
  ): Promise<string> {
    if (!this.ai) {
      throw new Error('GeminiProvider is not configured with an API key.');
    }

    let lastError: any;
    for (const model of this.modelCandidates) {
      try {
        const response = await this.ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction: options?.systemInstruction,
            temperature: options?.temperature ?? 0.7,
            maxOutputTokens: options?.maxTokens ?? 500,
          },
        });
        return response.text ?? '';
      } catch (error: any) {
        lastError = error;
        this.logger.warn(
          `Gemini model [${model}] failed (${error?.status ?? 'ERR'}): ${error?.message ?? error}`,
        );
      }
    }

    throw lastError ?? new Error('All Gemini models failed.');
  }

  async generateText(prompt: string, options?: AiPromptOptions): Promise<string> {
    return this.generateWithModelFallback(prompt, options);
  }

  async generateChat(messages: ChatMessage[], options?: AiPromptOptions): Promise<string> {
    const contents = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

    return this.generateWithModelFallback(contents, options);
  }
}
