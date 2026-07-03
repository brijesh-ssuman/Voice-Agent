import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../config/env';
import type { ConversationMessage } from '@shared/index';

interface GenerateResponseInput {
  conversationId: string;
  userMessage: string;
  history: ConversationMessage[];
  systemPrompt?: string;
}

type GeminiRole = 'user' | 'model';

interface GeminiContentPart {
  text: string;
}

interface GeminiContent {
  role: GeminiRole;
  parts: GeminiContentPart[];
}

export class GeminiService {
  private readonly client = new GoogleGenerativeAI(env.GEMINI_API_KEY);

  private readonly defaultSystemPrompt = 'You are a helpful, concise voice assistant for Khandelwal Motors.';

  public async generateResponse(input: GenerateResponseInput): Promise<string> {
    const model = this.client.getGenerativeModel({
      model: 'gemini-3.5-flash',
      systemInstruction: input.systemPrompt?.trim() || this.defaultSystemPrompt,
    });

    const contents: GeminiContent[] = input.history.map((message) => ({
      role: message.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: message.content }],
    }));

    contents.push({
      role: 'user',
      parts: [{ text: input.userMessage }],
    });

    const result = await model.generateContent({ contents });
    const response = await result.response;
    return response.text().trim();
  }

  public async generateTitle(messages: ConversationMessage[]): Promise<string> {
    const model = this.client.getGenerativeModel({ model: 'gemini-3.5-flash' });
    const transcriptText = messages.map((m) => `${m.role}: ${m.content}`).join('\n');
    const result = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [{
            text: `Summarize the following conversation into a short, clear title (max 6 words, no quotes, no punctuation at the end):\n\n${transcriptText}`,
          }],
        },
      ],
    });
    const response = await result.response;
    return response.text().trim();
  }
}

export const geminiService = new GeminiService();