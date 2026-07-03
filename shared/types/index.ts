export type ConversationRole = 'user' | 'assistant';

export interface PublicAppConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  appBaseUrl: string;
  googleClientId: string;
}

export interface SessionUser {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
}

export interface ConversationSummary {
  id: string;
  userId: string;
  startedAt: string;
  endedAt: string | null;
  messageCount: number;
  title: string | null;
}

export interface ConversationMessage {
  id: string;
  conversationId: string;
  role: ConversationRole;
  content: string;
  timestamp: string;
}

export interface VoiceStartRequest {
  conversationId?: string;
  systemPrompt?: string;
}

export interface VoiceStartResponse {
  conversationId: string;
  startedAt: string;
}

export interface VoiceStopResponse {
  conversationId: string;
  endedAt: string;
}

export interface ConversationHistoryResponse {
  conversations: ConversationSummary[];
}

export interface AuthSessionResponse {
  user: SessionUser | null;
}

export interface VoiceTranscriptEvent {
  conversationId: string;
  transcript: string;
  role: ConversationRole;
}

export interface VoiceAudioEvent {
  conversationId: string;
  audioBase64: string;
  mimeType: string;
}