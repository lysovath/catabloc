import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Groq from 'groq-sdk';
import { AiPromptOptions, AiProvider, ChatMessage } from '../ai-provider.interface.js';

@Injectable()
export class GroqProvider implements AiProvider {
  readonly name = 'groq';
  private readonly logger = new Logger(GroqProvider.name);
  private readonly groq: Groq | null = null;
  private readonly modelName = 'openai/gpt-oss-120b';

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('GROQ_API_KEY');
    if (apiKey) {
      this.groq = new Groq({ apiKey });
    } else {
      this.logger.warn('GROQ_API_KEY is not defined in configuration');
    }
  }

  async generateText(prompt: string, options?: AiPromptOptions): Promise<string> {
    if (!this.groq) {
      throw new Error('GroqProvider is not configured with an API key.');
    }

    const messages: Array<{ role: 'system' | 'user'; content: string }> = [];

    if (options?.systemInstruction) {
      messages.push({
        role: 'system',
        content: options.systemInstruction,
      });
    }

    messages.push({
      role: 'user',
      content: prompt,
    });

    const completion = await this.groq.chat.completions.create({
      model: this.modelName,
      messages,
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens ?? 500,
    });

    return completion.choices[0]?.message?.content ?? '';
  }

  async generateChat(messages: ChatMessage[], options?: AiPromptOptions): Promise<string> {
    if (!this.groq) {
      throw new Error('GroqProvider is not configured with an API key.');
    }

    const groqMessages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [];

    if (options?.systemInstruction) {
      groqMessages.push({
        role: 'system',
        content: options.systemInstruction,
      });
    }

    for (const msg of messages) {
      groqMessages.push({
        role: msg.role === 'assistant' ? 'assistant' : msg.role === 'system' ? 'system' : 'user',
        content: msg.content,
      });
    }

    const completion = await this.groq.chat.completions.create({
      model: this.modelName,
      messages: groqMessages,
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens ?? 500,
    });

    return completion.choices[0]?.message?.content ?? '';
  }
}
