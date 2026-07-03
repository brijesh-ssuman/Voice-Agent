export type ConversationViewState = 'idle' | 'listening' | 'speaking';

export type ConnectionState = 'connecting' | 'connected' | 'disconnected' | 'error';

export type { ConversationSummary, ConversationMessage, SessionUser } from '@shared/index';