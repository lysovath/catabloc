export interface AiPromptOptions {
  systemInstruction?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface AiProvider {
  readonly name: string;
  generateText(prompt: string, options?: AiPromptOptions): Promise<string>;
}
