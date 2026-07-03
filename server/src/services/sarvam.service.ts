import { Buffer } from 'node:buffer';
import { env } from '../config/env';
import { WebSocket } from 'ws';

interface SarvamTtsResult {
  audio: Buffer;
  mimeType: string;
}

interface StreamingSession {
  ws: WebSocket;
  pendingAudio: Buffer[];
  onTranscript: (transcript: string) => void;
}

export class SarvamService {
  private readonly apiKey = env.SARVAM_API_KEY;

  private readonly sttUrl = 'wss://api.sarvam.ai/speech-to-text/ws';

  private readonly ttsUrl = 'https://api.sarvam.ai/text-to-speech';

  private readonly sessions = new Map<string, StreamingSession>();

  public startStreamingTranscription(sessionId: string, onTranscript: (transcript: string) => void): Promise<void> {
    this.stopStreamingTranscription(sessionId);

    return new Promise((resolve, reject) => {
      // Connect with model and language as query params; pass API key in header.
      const url = `${this.sttUrl}?language-code=en-IN&model=saarika:v2.5`;
      const ws = new WebSocket(url, {
        headers: {
          'api-subscription-key': this.apiKey,
        },
      });

      const session: StreamingSession = {
        ws,
        pendingAudio: [],
        onTranscript,
      };

      // Store session immediately so callers can push audio while we await open.
      this.sessions.set(sessionId, session);

      let openTimeout: NodeJS.Timeout | undefined;

      const clearOpenTimeout = () => {
        if (openTimeout) {
          clearTimeout(openTimeout);
          openTimeout = undefined;
        }
      };

      const handleOpen = () => {
        try {
          // Sarvam expects configuration via connection query params and header.
          console.log(`sarvam: websocket opened for session ${sessionId} (api key redacted)`);
          if (session.pendingAudio.length > 0) {
            console.log('sarvam: websocket open, flushing', session.pendingAudio.length, 'pending chunks');
          }
          // Flush pending audio that may have accumulated while opening.
          // These are raw binary chunks; log only their sizes to avoid huge output.
          const pendingToFlush = session.pendingAudio.splice(0);
          pendingToFlush.forEach((chunk) => {
            try {
              console.log('sarvam: flushing pending chunk (raw bytes)=', chunk.length);
              // Use sendAudioChunk to ensure proper transcoding and retry behavior
              void this.sendAudioChunk(sessionId, chunk);
            } catch (err) {
              console.error('sarvam: failed to queue pending chunk for send', err);
            }
          });
          // Resolve to indicate the STT session is ready to accept live audio
          clearOpenTimeout();
          resolve();
        } catch (err) {
          clearOpenTimeout();
          reject(err);
        } finally {
          ws.removeListener('error', handleErrorBeforeOpen);
          ws.removeListener('close', handleCloseBeforeOpen);
        }
      };

      const handleErrorBeforeOpen = (err: Error) => {
        console.error('sarvam: websocket error before open', err);
        // cleanup stored session
        if (this.sessions.get(sessionId)?.ws === ws) {
          this.sessions.delete(sessionId);
        }
        clearOpenTimeout();
        reject(err);
      };

      const handleCloseBeforeOpen = () => {
        console.error('sarvam: websocket closed before open');
        if (this.sessions.get(sessionId)?.ws === ws) {
          this.sessions.delete(sessionId);
        }
        reject(new Error('Sarvam websocket closed before open'));
      };

      ws.once('open', handleOpen);
      ws.once('error', handleErrorBeforeOpen);
      ws.once('close', handleCloseBeforeOpen);

      // If WebSocket does not open within 5s, fail fast and surface error to caller
      openTimeout = setTimeout(() => {
        console.error('sarvam: websocket open timed out for session', sessionId);
        try {
          if (this.sessions.get(sessionId)?.ws === ws) {
            this.sessions.delete(sessionId);
          }
          ws.terminate();
        } catch {
          // ignore
        }
        reject(new Error('Sarvam websocket open timed out'));
      }, 5000);

      ws.on('message', (data) => {
        const message = typeof data === 'string' ? data : data.toString('utf8');
        // Log raw incoming message
        console.log('sarvam RECV:', message.slice(0, 1000));
        const transcript = this.parseTranscript(message);
        if (transcript) {
          console.log('sarvam: parsed transcript:', transcript.slice(0, 120));
          onTranscript(transcript);
        } else {
          console.log('sarvam: non-transcript or filtered message');
        }
      });

      ws.on('error', (error) => {
        console.error('Sarvam STT websocket error', error);
      });

      ws.on('close', (code, reason) => {
        const reasonText = reason ? reason.toString('utf8') : '';
        console.log('sarvam: websocket closed', { sessionId, code, reason: reasonText });
        if (this.sessions.get(sessionId)?.ws === ws) {
          this.sessions.delete(sessionId);
        }
      });
    });
  }

  public sendAudioChunk(sessionId: string, audioChunk: Buffer): void {
    // make sendAudioChunk asynchronous since we may transcode before sending
    void (async () => {
      const session = this.sessions.get(sessionId);
      if (!session) {
        console.warn('sarvam: sendAudioChunk called but no session for', sessionId);
        return;
      }

      const isOpen = session.ws.readyState === WebSocket.OPEN;
      console.log('sarvam: sendAudioChunk', sessionId, 'bytes=', audioChunk.length, 'wsOpen=', isOpen);

      if (isOpen) {
        try {
          const b64 = audioChunk.toString('base64');
          const payload = {
            audio: {
              data: b64,
              encoding: 'audio/wav',
              sample_rate: 16000,
            },
          };
          console.log('sarvam SEND (audio json) bytes_pcm=', audioChunk.length, 'base64_len=', b64.length);
          session.ws.send(JSON.stringify(payload));
        } catch (err) {
          console.error('sarvam: failed to send chunk immediately, queuing', err);
          session.pendingAudio.push(audioChunk);
        }
        return;
      }

      session.pendingAudio.push(audioChunk);
      console.log('sarvam: queued chunk, pending count=', session.pendingAudio.length);
    })();
  }


  public isSessionOpen(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    return !!session && session.ws.readyState === WebSocket.OPEN;
  }

  public stopStreamingTranscription(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (!session) {
      return;
    }

    session.ws.close();
    this.sessions.delete(sessionId);
  }

  public async textToSpeech(text: string): Promise<SarvamTtsResult> {
    const response = await fetch(this.ttsUrl, {
      method: 'POST',
      headers: {
        'api-subscription-key': this.apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        target_language_code: 'en-IN',
        model: 'bulbul:v3',
        speaker: 'shubh',
      }),
    });

    if (!response.ok) {
      throw new Error(`Sarvam TTS failed with status ${response.status}`);
    }

    const payload = await response.json() as { audios?: string[] };
    const audioBase64 = payload.audios?.[0];

    if (typeof audioBase64 !== 'string' || !audioBase64.trim()) {
      throw new Error('Sarvam TTS returned no audio payload');
    }

    const bytes = Buffer.from(audioBase64, 'base64');
    return {
      audio: bytes,
      mimeType: 'audio/wav',
    };
  }

  // Helper to log raw sends of binary audio
  private logSendAudio(sessionId: string, buf: Buffer) {
    console.log('sarvam SEND (audio bytes)=', sessionId, buf.length);
  }
  

  private parseTranscript(message: string): string | null {
    try {
      const payload = JSON.parse(message) as Record<string, unknown>;
      // If the service returned an error payload, log and don't forward to the UI as a transcript
      if (payload['type'] === 'error' || (payload['data'] && typeof payload['data'] === 'object' && (payload['data'] as any).message)) {
        console.warn('sarvam: received error payload, filtering out:', JSON.stringify(payload).slice(0, 200));
        return null;
      }

      const data = payload['data'];
      if (data && typeof data === 'object') {
        const transcriptValue = (data as Record<string, unknown>)['transcript'];
        if (typeof transcriptValue === 'string' && transcriptValue.trim()) {
          return transcriptValue.trim();
        }
      }

      if (typeof payload['transcript'] === 'string' && payload['transcript'].trim()) {
        return payload['transcript'].trim();
      }
      if (typeof payload['text'] === 'string' && payload['text'].trim()) {
        return payload['text'].trim();
      }
      if (typeof payload['message'] === 'string' && payload['message'].trim()) {
        return payload['message'].trim();
      }
    } catch {
      // Some servers may send plain text payloads.
    }

    return message.trim() ? message.trim() : null;
  }
}

export const sarvamService = new SarvamService();