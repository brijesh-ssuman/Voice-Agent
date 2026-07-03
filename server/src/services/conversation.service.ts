import type { ConversationHistoryResponse, VoiceStartResponse, VoiceStopResponse } from '@shared/index';
import { createConversation, endConversation, getConversationHistory, getConversationMessages, saveMessage, updateConversationTitle } from './supabase.service';
import { geminiService } from './gemini.service';
import type { ConversationMessage } from '@shared/index';

export class ConversationService {
  public async startConversation(userId: string): Promise<VoiceStartResponse> {
    const conversation = await createConversation(userId);
    return {
      conversationId: conversation.id,
      startedAt: conversation.startedAt,
    };
  }

  public async stopConversation(conversationId: string, userId: string): Promise<VoiceStopResponse> {
    const conversation = await endConversation(conversationId, userId);
    return {
      conversationId: conversation.id,
      endedAt: conversation.endedAt ?? new Date().toISOString(),
    };
  }

  public async persistUserMessage(conversationId: string, content: string): Promise<ConversationMessage> {
    return saveMessage({ conversationId, role: 'user', content });
  }

  public async persistAssistantMessage(conversationId: string, content: string): Promise<ConversationMessage> {
    return saveMessage({ conversationId, role: 'assistant', content });
  }

  public async loadHistory(userId: string): Promise<ConversationHistoryResponse> {
    return getConversationHistory(userId);
  }

  public async loadMessages(conversationId: string): Promise<ConversationMessage[]> {
    return getConversationMessages(conversationId);
  }

  public async generateAndSaveTitle(conversationId: string): Promise<void> {
    const messages = await getConversationMessages(conversationId);
    if (messages.length === 0) {
      return;
    }

    const title = await geminiService.generateTitle(messages);
    await updateConversationTitle(conversationId, title);
  }
}

export const conversationService = new ConversationService();