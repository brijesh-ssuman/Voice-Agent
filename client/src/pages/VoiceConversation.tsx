import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { MicButton } from '../components/MicButton';
import { TranscriptPanel } from '../components/TranscriptPanel';
import { useAuth } from '../hooks/useAuth';
import { apiJson } from '../utils/api';
import { formatTimer } from '../utils/date';
import { createPcmRecorder, type PcmRecorderHandle } from '../services/pcm-recorder';
import { createVoiceSocket, type VoiceSocket } from '../services/socket.service';
import type { ConversationViewState } from '../types';

interface TranscriptItem {
  id: string;
  title: string;
  transcript: string;
  timestamp: string;
  tone: 'user' | 'assistant';
}

export function VoiceConversationPage() {
  const { conversationId: conversationIdParam } = useParams();
  const { accessToken } = useAuth();
  const navigate = useNavigate();
  const socketRef = useRef<VoiceSocket | null>(null);
  const pcmRecorderRef = useRef<PcmRecorderHandle | null>(null);
  const timerRef = useRef<number | null>(null);
  const [connectionState, setConnectionState] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('connecting');
  const [voiceState, setVoiceState] = useState<ConversationViewState>('idle');
  const [isConversationActive, setIsConversationActive] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(conversationIdParam ?? null);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [userTranscripts, setUserTranscripts] = useState<TranscriptItem[]>([]);
  const [assistantTranscripts, setAssistantTranscripts] = useState<TranscriptItem[]>([]);

  const systemPrompt = useMemo(
    () => 'You are a helpful, concise voice assistant for Khandelwal Motors.',
    [],
  );

  useEffect(() => {
    if (!accessToken) {
      return;
    }

    const socket = createVoiceSocket(accessToken);
    socketRef.current = socket;

    const logEvent = (eventName: string, payload?: unknown) => {
      console.log('socket event:', eventName, payload);
    };

    socket.on('connect', () => {
      logEvent('connect');
      setConnectionState('connected');
    });
    socket.on('disconnect', () => {
      logEvent('disconnect');
      setConnectionState('disconnected');
    });
    socket.on('voice-error', (payload) => {
      logEvent('voice-error', payload);
      setConnectionState('error');
    });
    socket.on('conversation-ready', (payload) => {
      logEvent('conversation-ready', payload);
      setConversationId(payload.conversationId);
      setIsConversationActive(true);
      setVoiceState('idle');
      setTimerSeconds(0);
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
      }
      timerRef.current = window.setInterval(() => {
        setTimerSeconds((seconds) => seconds + 1);
      }, 1000);
    });
    socket.on('conversation-started', (payload) => {
      logEvent('conversation-started', payload);
      setConversationId(payload.conversationId);
      setIsConversationActive(true);
      setVoiceState('idle');
      setTimerSeconds(0);
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
      }
      timerRef.current = window.setInterval(() => {
        setTimerSeconds((seconds) => seconds + 1);
      }, 1000);
    });
    socket.on('user-transcript', (payload) => {
      logEvent('user-transcript', payload);
      setUserTranscripts((current) => [
        {
          id: `${payload.conversationId}-${Date.now()}-user`,
          title: 'You',
          transcript: payload.transcript,
          timestamp: new Date().toISOString(),
          tone: 'user',
        },
        ...current,
      ]);
    });
    socket.on('assistant-transcript', (payload) => {
      logEvent('assistant-transcript', payload);
      setAssistantTranscripts((current) => [
        {
          id: `${payload.conversationId}-${Date.now()}-assistant`,
          title: 'AI Assistant',
          transcript: payload.transcript,
          timestamp: new Date().toISOString(),
          tone: 'assistant',
        },
        ...current,
      ]);
    });
    socket.on('assistant-audio', async (payload) => {
      logEvent('assistant-audio', payload);
      setVoiceState('speaking');
      const blob = new Blob([Uint8Array.from(atob(payload.audioBase64), (character) => character.charCodeAt(0))], {
        type: payload.mimeType,
      });
      const audioUrl = URL.createObjectURL(blob);
      const audio = new Audio(audioUrl);
      audio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        setVoiceState('listening');
      };
      await audio.play();
    });

    if (conversationIdParam) {
      socket.emit('start-conversation', {
        conversationId: conversationIdParam,
        systemPrompt,
      });
    }

    socket.on('conversation-ended', (payload) => {
      logEvent('conversation-ended', payload);
      void handleStopMic();
      setIsConversationActive(false);
      setMicActive(false);
      setVoiceState('idle');
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
      }
    });

    socket.on('connection-status', (payload) => {
      logEvent('connection-status', payload);
      setConnectionState(payload.status as 'connecting' | 'connected' | 'disconnected' | 'error');
    });

    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
      }
      void pcmRecorderRef.current?.stop();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [conversationIdParam, accessToken, systemPrompt]);


  async function handleStartConversation() {
    if (!accessToken || !socketRef.current) {
      console.warn('Cannot start conversation without access token or socket');
      return;
    }

    if (isConversationActive) {
      return;
    }

    try {
      if (!conversationId) {
        const result = await apiJson<{ conversationId: string; startedAt: string }>('/api/conversation/start', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({ systemPrompt }),
        });

        setConversationId(result.conversationId);
        socketRef.current?.emit('start-conversation', {
          conversationId: result.conversationId,
          systemPrompt,
        });
        navigate(`/voice/${result.conversationId}`, { replace: true });
      } else {
        socketRef.current?.emit('start-conversation', {
          conversationId,
          systemPrompt,
        });
      }
    } catch (error) {
      console.error('Failed to start conversation', error);
    }
  }

  async function handleStopConversation() {
    if (!socketRef.current || !conversationId) {
      return;
    }

    await handleStopMic();

    try {
      socketRef.current.emit('stop-conversation', conversationId);
    } catch (error) {
      console.error('Failed to emit stop-conversation', error);
    }

    setIsConversationActive(false);
    setConversationId(null);
    setMicActive(false);
    setVoiceState('idle');
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
    }
  }

  async function handleStartMic() {
    if (voiceState === 'speaking') {
      return;
    }

    if (!isConversationActive || !conversationId) {
      console.warn('Start Mic requires an active conversation session');
      return;
    }

    if (micActive || pcmRecorderRef.current) {
      return;
    }

    try {
      const recorder = await createPcmRecorder((chunk) => {
        try {
          const rawBuffer = chunk.buffer.slice(chunk.byteOffset, chunk.byteOffset + chunk.byteLength) as ArrayBuffer;
          socketRef.current?.emit('audio-chunk', rawBuffer);
        } catch (err) {
          console.error('Error emitting raw PCM chunk', err);
        }
      });
      pcmRecorderRef.current = recorder;
      setMicActive(true);
      setVoiceState('listening');
    } catch (err) {
      console.error('Unable to create PCM recorder', err);
      setVoiceState('idle');
      setMicActive(false);
    }
  }

  async function handleStopMic() {
    if (!pcmRecorderRef.current) {
      setMicActive(false);
      return;
    }

    try {
      await pcmRecorderRef.current.stop();
    } catch (err) {
      console.error('Error stopping PCM recorder', err);
    }

    pcmRecorderRef.current = null;
    setMicActive(false);
    setVoiceState('idle');
  }

  const statusMeta = {
    connecting: { label: 'Connecting…', dot: 'bg-sun-400 animate-pulse' },
    connected: { label: 'Connected', dot: 'bg-emerald-400' },
    disconnected: { label: 'Disconnected', dot: 'bg-slate-500' },
    error: { label: 'Connection error', dot: 'bg-rose-500' },
  }[connectionState];

  const voiceHint = {
    idle: micActive ? 'Mic is live' : 'Tap "Start Mic" to speak',
    listening: 'Listening…',
    speaking: 'Assistant is responding…',
  }[voiceState];

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(37,184,245,0.2),_transparent_35%),linear-gradient(180deg,_#07111f_0%,_#0c1729_100%)] text-white">
      <Navbar onNavigateDashboard={() => navigate('/dashboard')} />
      <main className="mx-auto max-w-6xl px-4 py-8 lg:px-8">
        <section className="rounded-[2rem] border border-white/8 bg-ink-900/70 p-6 shadow-glow backdrop-blur lg:p-8">
          <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_320px]">
            {/* ---------- Main column ---------- */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-[0.35em] text-accent-400">Voice Room</p>
                  <h1 className="mt-2 text-3xl font-semibold tracking-tight lg:text-4xl">Conversation</h1>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300">
                    <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} />
                    {statusMeta.label}
                  </div>
                  {isConversationActive && (
                    <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 tabular-nums">
                      {formatTimer(timerSeconds)}
                    </div>
                  )}
                </div>
              </div>

              {/* Mic hero */}
              <div className="mt-10 flex flex-col items-center gap-6 rounded-3xl border border-white/8 bg-white/[0.03] py-10">
                <MicButton
                  state={voiceState}
                  onClick={() => void (micActive ? handleStopMic() : handleStartMic())}
                  disabled={!conversationId || !isConversationActive || connectionState === 'error'}
                />
                <div className="text-center">
                  <div className="text-lg font-semibold text-white">{voiceHint}</div>
                  <p className="mt-2 max-w-sm text-sm text-slate-400">
                    The audio pipeline is live over Socket.IO and every exchange is saved automatically.
                  </p>
                  {!conversationId && (
                    <p className="mt-2 text-xs text-slate-500">Start a conversation first to enable the mic.</p>
                  )}
                </div>
              </div>

              {/* Transcripts */}
              <div className="mt-8 grid gap-5 lg:grid-cols-2">
                <TranscriptPanel
                  title="User transcript"
                  entries={userTranscripts}
                  emptyLabel="Your spoken text will appear here in real time."
                />
                <TranscriptPanel
                  title="AI transcript"
                  entries={assistantTranscripts}
                  emptyLabel="The assistant response will appear here after Gemini returns."
                />
              </div>
            </div>

            {/* ---------- Side panel ---------- */}
            <aside className="space-y-4 xl:sticky xl:top-8 xl:self-start">
              <div className="rounded-3xl border border-white/8 bg-white/5 p-5">
                <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Connection status</h2>
                <div className="mt-3 flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${statusMeta.dot}`} />
                  <p className="text-xl font-semibold capitalize text-white">{connectionState}</p>
                </div>
              </div>

              <div className="rounded-3xl border border-white/8 bg-white/5 p-5">
                <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Controls</h3>

                <button
                  type="button"
                  onClick={() => void (isConversationActive ? handleStopConversation() : handleStartConversation())}
                  className={`mt-3 w-full rounded-2xl px-5 py-3 text-sm font-semibold transition hover:scale-[1.01] ${
                    isConversationActive
                      ? 'bg-rose-500/90 text-white hover:bg-rose-500'
                      : 'bg-gradient-to-r from-slate-500 to-slate-700 text-white'
                  }`}
                >
                  {isConversationActive ? 'Stop Conversation' : 'Start Conversation'}
                </button>

                <button
                  type="button"
                  onClick={() => void (micActive ? handleStopMic() : handleStartMic())}
                  disabled={!conversationId || !isConversationActive || connectionState === 'error'}
                  className="mt-3 w-full rounded-2xl bg-gradient-to-r from-accent-500 to-sun-400 px-5 py-3 text-sm font-semibold text-ink-950 transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {micActive ? 'Stop Mic' : 'Start Mic'}
                </button>

                {connectionState === 'error' && (
                  <p className="mt-3 text-xs text-rose-400">
                    Connection failed. Try restarting the conversation.
                  </p>
                )}
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Session notes</h3>
                <div className="rounded-2xl border border-white/10 bg-ink-950/40 p-4 text-sm leading-6 text-slate-300">
                  Google OAuth is handled by Supabase Auth. Audio capture, transcript persistence, and response
                  playback are all routed through the same conversation pipeline.
                </div>
              </div>
            </aside>
          </div>
        </section>
      </main>
    </div>
  );
}
