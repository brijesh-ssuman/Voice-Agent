import type { Server as HttpServer } from 'node:http';
import { Server as SocketIOServer, type Socket } from 'socket.io';
import { authenticateSocket } from '../middleware/auth.middleware';
import { conversationService } from '../services/conversation.service';
import { geminiService } from '../services/gemini.service';
import { sarvamService } from '../services/sarvam.service';
import { bufferToBase64Audio, normalizeAudioChunk } from '../services/audio.service';
import type { AuthenticatedRequestUser, VoiceSessionState } from '../models/conversation.model';
import type { VoiceAudioEvent, VoiceTranscriptEvent, VoiceStartRequest } from '@shared/index';
import { HttpError } from '../utils/http-error';
import { getConversationOwner } from '../services/supabase.service';

const activeSessions = new Map<string, VoiceSessionState>();
const disconnectGracePeriodMs = 15_000;

function getSessionKey(socket: Socket) {
  return socket.data.user?.id ?? socket.id;
}

function clearDisconnectTimer(session: VoiceSessionState) {
  if (session.disconnectTimer) {
    clearTimeout(session.disconnectTimer);
    session.disconnectTimer = undefined;
  }
}

function registerDisconnectCleanup(socket: Socket) {
  const user = socket.data.user as AuthenticatedRequestUser | undefined;
  if (!user) {
    return;
  }

  const session = activeSessions.get(user.id);
  if (!session) {
    return;
  }

  clearDisconnectTimer(session);
  session.disconnectTimer = setTimeout(async () => {
    activeSessions.delete(user.id);
    try {
      await conversationService.stopConversation(session.conversationId, session.userId);
    } catch {
      // Connection cleanup should not crash the gateway.
    }
  }, disconnectGracePeriodMs);
}

export function registerVoiceGateway(httpServer: HttpServer) {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: true,
      credentials: true,
    },
    path: '/ws/socket.io',
  });

  const namespace = io.of('/ws/voice');
  namespace.use(authenticateSocket);

  namespace.on('connection', (socket) => {
    const user = socket.data.user as AuthenticatedRequestUser;
    const sessionKey = getSessionKey(socket);

    socket.emit('connection-status', { status: 'connected' });

    socket.on('start-conversation', async (payload: VoiceStartRequest | undefined, ack?: (response: unknown) => void) => {
      try {
        const previousSession = activeSessions.get(sessionKey);
        if (previousSession) {
          clearDisconnectTimer(previousSession);
          sarvamService.stopStreamingTranscription(previousSession.conversationId);
        }

        let result = payload?.conversationId
          ? { conversationId: payload.conversationId, startedAt: new Date().toISOString() }
          : await conversationService.startConversation(user.id);

        if (payload?.conversationId) {
          const ownerId = await getConversationOwner(payload.conversationId);
          if (!ownerId || ownerId !== user.id) {
            throw new HttpError(403, 'Conversation access denied');
          }
          result = {
            conversationId: payload.conversationId,
            startedAt: new Date().toISOString(),
          };
        }

        activeSessions.set(sessionKey, {
          conversationId: result.conversationId,
          userId: user.id,
          socketId: socket.id,
          systemPrompt: payload?.systemPrompt?.trim() || 'You are a helpful, concise voice assistant for Khandelwal Motors.',
          startedAt: result.startedAt,
          pendingAudio: [],
          sarvamReady: false,
        });

        try {
          await sarvamService.startStreamingTranscription(result.conversationId, async (transcript) => {
            try {
              await conversationService.persistUserMessage(result.conversationId, transcript);

              const userTranscriptEvent: VoiceTranscriptEvent = {
                conversationId: result.conversationId,
                transcript,
                role: 'user',
              };
              socket.emit('user-transcript', userTranscriptEvent);

              const history = await conversationService.loadMessages(result.conversationId);
              const historyWithoutCurrentUserTurn = history.slice(0, -1);
              const assistantText = await geminiService.generateResponse({
                conversationId: result.conversationId,
                userMessage: transcript,
                history: historyWithoutCurrentUserTurn,
                systemPrompt: payload?.systemPrompt?.trim() || 'You are a helpful, concise voice assistant for Khandelwal Motors.',
              });

              await conversationService.persistAssistantMessage(result.conversationId, assistantText);

              const assistantTranscriptEvent: VoiceTranscriptEvent = {
                conversationId: result.conversationId,
                transcript: assistantText,
                role: 'assistant',
              };
              socket.emit('assistant-transcript', assistantTranscriptEvent);

              const tts = await sarvamService.textToSpeech(assistantText);
              const audioEvent: VoiceAudioEvent = {
                conversationId: result.conversationId,
                audioBase64: bufferToBase64Audio(tts.audio),
                mimeType: tts.mimeType,
              };
              socket.emit('assistant-audio', audioEvent);
            } catch (error) {
              console.error(error);
              const message = error instanceof Error ? error.message : 'Voice processing failed';
              socket.emit('voice-error', { message });
            }
          });

          // verify Sarvam session is still open before marking ready
          const session = activeSessions.get(sessionKey);
          const sarvamOpen = sarvamService.isSessionOpen(result.conversationId);
          if (!sarvamOpen) {
            console.error('voice.gateway: Sarvam session not open after startStreamingTranscription for', result.conversationId);
            activeSessions.delete(sessionKey);
            const message = 'Failed to initialize STT session';
            socket.emit('voice-error', { message });
            ack?.({ error: message });
            return;
          }

          // mark session as ready and flush pending audio
          if (session) {
            session.sarvamReady = true;
            const pending = session.pendingAudio ?? [];
            if (pending.length > 0) {
              console.log('voice.gateway: flushing', pending.length, 'pending chunks for', session.conversationId);
            }
            pending.splice(0).forEach((chunk) => {
              if (sarvamService.isSessionOpen(session.conversationId)) {
                sarvamService.sendAudioChunk(session.conversationId, chunk);
              } else {
                console.warn('voice.gateway: skipping flush because Sarvam session closed for', session.conversationId);
              }
            });
          }

          socket.join(result.conversationId);
          socket.emit('conversation-ready', result);
          socket.emit('conversation-started', result);
          ack?.(result);
        } catch (err) {
          console.error('voice.gateway: failed to start Sarvam STT session', err);
          activeSessions.delete(sessionKey);
          const message = err instanceof Error ? err.message : 'Failed to initialize STT session';
          socket.emit('voice-error', { message });
          ack?.({ error: message });
        }
      } catch (error) {
        console.error(error);
        const message = error instanceof Error ? error.message : 'Failed to start conversation';
        socket.emit('voice-error', { message });
        ack?.({ error: message });
      }
    });

    socket.on('audio-chunk', async (chunk: ArrayBuffer | Uint8Array | Buffer | string) => {
      const session = activeSessions.get(sessionKey);
      if (!session) {
        socket.emit('voice-error', { message: 'Conversation has not been started' });
        return;
      }

      clearDisconnectTimer(session);

      try {
        const audioBuffer = normalizeAudioChunk(chunk);
        console.log('voice.gateway: received chunk for conversation', session.conversationId, 'bytes=', audioBuffer.length);

        // If the Sarvam STT session is not open on the service, buffer locally
        const sarvamOpen = sarvamService.isSessionOpen(session.conversationId);
        if (!session.sarvamReady || !sarvamOpen) {
          session.pendingAudio = session.pendingAudio ?? [];
          session.pendingAudio.push(audioBuffer);
          // cap pending queue to avoid unbounded memory growth
          const maxPending = 50;
          if (session.pendingAudio.length > maxPending) {
            session.pendingAudio.splice(0, session.pendingAudio.length - maxPending);
            console.warn('voice.gateway: pendingAudio capped to', maxPending, 'chunks for', session.conversationId);
          }
          console.log('voice.gateway: queued chunk, pending count=', session.pendingAudio.length, 'sarvamOpen=', sarvamOpen, 'sarvamReady=', !!session.sarvamReady);
          return;
        }

        sarvamService.sendAudioChunk(session.conversationId, audioBuffer);
      } catch (error) {
        console.error('voice.gateway: error handling audio-chunk', error);
        const message = error instanceof Error ? error.message : 'Voice processing failed';
        socket.emit('voice-error', { message });
      }
    });

    socket.on('stop-conversation', async (conversationId?: string, ack?: (response: unknown) => void) => {
      const session = activeSessions.get(sessionKey);
      const activeConversationId = conversationId ?? session?.conversationId;

      if (!activeConversationId) {
        ack?.({ error: 'No active conversation' });
        return;
      }

      try {
        clearDisconnectTimer(session as VoiceSessionState);
        sarvamService.stopStreamingTranscription(activeConversationId);
        const result = await conversationService.stopConversation(activeConversationId, user.id);
        activeSessions.delete(sessionKey);
        socket.leave(activeConversationId);
        try {
          await conversationService.generateAndSaveTitle(activeConversationId);
        } catch (titleError) {
          console.error('Failed to generate conversation title', titleError);
        }
        socket.emit('conversation-ended', result);
        ack?.(result);
      } catch (error) {
        console.error(error);
        const message = error instanceof Error ? error.message : 'Failed to stop conversation';
        socket.emit('voice-error', { message });
        ack?.({ error: message });
      }
    });

    socket.on('disconnect', () => {
      const session = activeSessions.get(sessionKey);
      if (session) {
        sarvamService.stopStreamingTranscription(session.conversationId);
      }
      registerDisconnectCleanup(socket);
    });
  });

  return io;
}