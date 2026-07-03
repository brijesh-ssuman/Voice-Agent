export interface PcmRecorderHandle {
  stop: () => Promise<void>;
}

function convertFloat32ToInt16(float32Array: Float32Array): Int16Array {
  const int16Array = new Int16Array(float32Array.length);
  for (let i = 0; i < float32Array.length; i += 1) {
    const sample = float32Array[i] ?? 0;
    const clamped = Math.max(-1, Math.min(1, sample));
    int16Array[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return int16Array;
}

function resampleBuffer(buffer: Float32Array, inputSampleRate: number, outputSampleRate: number): Float32Array {
  if (outputSampleRate === inputSampleRate) {
    return buffer;
  }

  const sampleRateRatio = inputSampleRate / outputSampleRate;
  const newLength = Math.round(buffer.length / sampleRateRatio);
  const result = new Float32Array(newLength);
  let offsetResult = 0;
  let offsetBuffer = 0;

  while (offsetResult < newLength) {
    const nextOffsetBuffer = (offsetResult + 1) * sampleRateRatio;
    const currentOffsetBuffer = Math.floor(offsetBuffer);
    const nextOffsetBufferFloor = Math.min(buffer.length - 1, Math.floor(nextOffsetBuffer));
    const remainder = offsetBuffer - currentOffsetBuffer;
    const currentSample = buffer[currentOffsetBuffer] ?? 0;
    const nextSample = buffer[nextOffsetBufferFloor] ?? 0;
    const sample = currentSample * (1 - remainder) + nextSample * remainder;
    result[offsetResult] = sample;
    offsetResult += 1;
    offsetBuffer += sampleRateRatio;
  }

  return result;
}

export async function createPcmRecorder(
  onChunk: (chunk: Int16Array) => void,
): Promise<PcmRecorderHandle> {
  const audioContext = new AudioContext({ sampleRate: 16000 });
  await audioContext.audioWorklet.addModule(new URL('./pcm-worklet-processor.ts', import.meta.url));

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      channelCount: 1,
      sampleRate: 16000,
      sampleSize: 16,
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  });
  const source = audioContext.createMediaStreamSource(stream);
  const workletNode = new AudioWorkletNode(audioContext, 'pcm-processor', {
    channelCount: 1,
    channelCountMode: 'explicit',
    outputChannelCount: [1],
  });

  workletNode.port.onmessage = (event) => {
    const float32 = event.data as Float32Array;
    const sampleRate = audioContext.sampleRate;
    const resampled = sampleRate === 16000 ? float32 : resampleBuffer(float32, sampleRate, 16000);
    const int16 = convertFloat32ToInt16(resampled);
    onChunk(int16);
  };

  source.connect(workletNode);

  return {
    async stop() {
      workletNode.port.onmessage = null;
      workletNode.disconnect();
      source.disconnect();
      stream.getTracks().forEach((track) => track.stop());
      await audioContext.close();
    },
  };
}
