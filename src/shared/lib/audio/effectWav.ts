import { EFFECT_SAMPLE_RATE_HZ, EFFECT_VOLUME } from '@game/shared/config/audio';

const PCM_FORMAT = 1;
const MONO_CHANNEL_COUNT = 1;
const BITS_PER_SAMPLE = 16;
const BYTES_PER_SAMPLE = Int16Array.BYTES_PER_ELEMENT;
const MAX_PCM16_SAMPLE = 2 ** (BITS_PER_SAMPLE - 1) - 1;
const PCM_FORMAT_CHUNK_BYTES = 16;
const RIFF_CHUNK_HEADER_BYTES = 8;
const WAVE_FORMAT_ID_BYTES = 4;
const WAVE_HEADER_BYTES = WAVE_FORMAT_ID_BYTES + PCM_FORMAT_CHUNK_BYTES + 3 * RIFF_CHUNK_HEADER_BYTES;

export interface EffectSettings {
  startFrequencyHz: number;
  endFrequencyHz: number;
  durationSeconds: number;
}

export function createEffectWav(settings: EffectSettings, waveform: 'triangle' | 'sine'): string {
  const sampleCount = Math.ceil(settings.durationSeconds * EFFECT_SAMPLE_RATE_HZ);
  const sampleDataBytes = sampleCount * BYTES_PER_SAMPLE;
  const bytes = new Uint8Array(WAVE_HEADER_BYTES + sampleDataBytes);
  const view = new DataView(bytes.buffer);

  let offset = 0;
  const encoder = new TextEncoder();
  const writeText = (value: string): void => {
    const encoded = encoder.encode(value);
    bytes.set(encoded, offset);
    offset += encoded.length;
  };
  const writeUint32 = (value: number): void => {
    view.setUint32(offset, value, true);
    offset += Uint32Array.BYTES_PER_ELEMENT;
  };
  const writeUint16 = (value: number): void => {
    view.setUint16(offset, value, true);
    offset += Uint16Array.BYTES_PER_ELEMENT;
  };

  writeText('RIFF');
  writeUint32(bytes.length - RIFF_CHUNK_HEADER_BYTES);
  writeText('WAVE');
  writeText('fmt ');
  writeUint32(PCM_FORMAT_CHUNK_BYTES);
  writeUint16(PCM_FORMAT);
  writeUint16(MONO_CHANNEL_COUNT);
  writeUint32(EFFECT_SAMPLE_RATE_HZ);
  const blockAlign = MONO_CHANNEL_COUNT * BYTES_PER_SAMPLE;
  writeUint32(EFFECT_SAMPLE_RATE_HZ * blockAlign);
  writeUint16(blockAlign);
  writeUint16(BITS_PER_SAMPLE);
  writeText('data');
  writeUint32(sampleDataBytes);

  let phase = 0;
  const radiansPerCycle = Math.PI * 2;
  for (let index = 0; index < sampleCount; index += 1) {
    const progress = index / sampleCount;
    const frequencyHz = settings.startFrequencyHz + (settings.endFrequencyHz - settings.startFrequencyHz) * progress;
    phase += (radiansPerCycle * frequencyHz) / EFFECT_SAMPLE_RATE_HZ;
    const wave = waveform === 'triangle'
      ? 2 * Math.abs(2 * ((phase / radiansPerCycle) % 1) - 1) - 1
      : Math.sin(phase);
    view.setInt16(offset, wave * (1 - progress) * EFFECT_VOLUME * MAX_PCM16_SAMPLE, true);
    offset += BYTES_PER_SAMPLE;
  }
  let binary = '';
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return `data:audio/wav;base64,${btoa(binary)}`;
}
