import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';
import { AiPromptOptions, AiProvider, ChatMessage } from '../ai-provider.interface.js';

@Injectable()
export class GeminiProvider implements AiProvider {
  readonly name = 'gemini';
  private readonly logger = new Logger(GeminiProvider.name);
  private readonly ai: GoogleGenAI | null = null;
  private readonly modelName = 'gemini-3.1-flash-lite';

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    if (apiKey) {
      this.ai = new GoogleGenAI({ apiKey });
    } else {
      this.logger.warn('GEMINI_API_KEY is not defined in configuration');
    }
  }

  async generateText(prompt: string, options?: AiPromptOptions): Promise<string> {
    if (!this.ai) {
      throw new Error('GeminiProvider is not configured with an API key.');
    }

    const response = await this.ai.models.generateContent({
      model: this.modelName,
      contents: prompt,
      config: {
        systemInstruction: options?.systemInstruction,
        temperature: options?.temperature ?? 0.7,
        maxOutputTokens: options?.maxTokens ?? 500,
      },
    });

    return response.text ?? '';
  }

  async generateChat(messages: ChatMessage[], options?: AiPromptOptions): Promise<string> {
    if (!this.ai) {
      throw new Error('GeminiProvider is not configured with an API key.');
    }

    const contents = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

    const response = await this.ai.models.generateContent({
      model: this.modelName,
      contents,
      config: {
        systemInstruction: options?.systemInstruction,
        temperature: options?.temperature ?? 0.7,
        maxOutputTokens: options?.maxTokens ?? 500,
      },
    });

    return response.text ?? '';
  }
}
