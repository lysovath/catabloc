export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface AiPromptOptions {
  systemInstruction?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface AiProvider {
  readonly name: string;
  generateText(prompt: string, options?: AiPromptOptions): Promise<string>;
  generateChat(messages: ChatMessage[], options?: AiPromptOptions): Promise<string>;
}
