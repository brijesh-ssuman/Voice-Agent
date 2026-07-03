import type { ConversationMessage, ConversationSummary, SessionUser } from '@shared/index';

export interface AuthenticatedRequestUser extends SessionUser {
  accessToken: string;
}

export interface ConversationRow {
  id: string;
  user_id: string;
  started_at: string;
  ended_at: string | null;
  title: string | null;
}

export interface MessageRow {
  id: string;
  conversation_id: string;
  role: ConversationMessage['role'];
  content: string;
  timestamp: string;
}

export interface ConversationWithMessages extends ConversationSummary {
  messages: ConversationMessage[];
}

export interface VoiceSessionState {
  conversationId: string;
  userId: string;
  socketId: string;
  systemPrompt: string;
  startedAt: string;
  disconnectTimer?: NodeJS.Timeout;
  // Buffer audio chunks received before the STT websocket is ready
  pendingAudio?: Buffer[];
  // Whether the Sarvam STT session is fully established and open
  sarvamReady?: boolean;
}

export interface SocketAuthPayload {
  token?: string;
  conversationId?: string;
}