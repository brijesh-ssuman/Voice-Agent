import { Buffer } from 'node:buffer';

export function normalizeAudioChunk(chunk: ArrayBuffer | Uint8Array | Buffer | string): Buffer {
  if (typeof chunk === 'string') {
    return Buffer.from(chunk, 'base64');
  }

  if (Buffer.isBuffer(chunk)) {
    return chunk;
  }

  if (chunk instanceof ArrayBuffer) {
    return Buffer.from(new Uint8Array(chunk));
  }

  return Buffer.from(chunk.buffer.slice(chunk.byteOffset, chunk.byteOffset + chunk.byteLength));
}

export function bufferToBase64Audio(buffer: Buffer): string {
  return buffer.toString('base64');
}