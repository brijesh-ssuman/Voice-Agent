import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';

export interface VoiceSocketServerEvents {
  'connection-status': (payload: { status: string }) => void;
  'conversation-started': (payload: { conversationId: string; startedAt: string }) => void;
  'user-transcript': (payload: { conversationId: string; transcript: string; role: 'user' }) => void;
  'assistant-transcript': (payload: { conversationId: string; transcript: string; role: 'assistant' }) => void;
  'assistant-audio': (payload: { conversationId: string; audioBase64: string; mimeType: string }) => void;
  'conversation-ended': (payload: { conversationId: string; endedAt: string }) => void;
  'voice-error': (payload: { message: string }) => void;
}

export interface VoiceSocketClientEvents {
  'start-conversation': (payload?: { conversationId?: string; systemPrompt?: string }) => void;
  'audio-chunk': (payload: ArrayBuffer | Uint8Array | string) => void;
  'stop-conversation': (conversationId?: string) => void;
}

export type VoiceSocket = Socket<VoiceSocketServerEvents, VoiceSocketClientEvents>;

export function createVoiceSocket(accessToken: string): VoiceSocket {
  return io('/ws/voice', {
    path: '/ws/socket.io',
    transports: ['websocket'],
    auth: {
      token: accessToken,
    },
  });
}