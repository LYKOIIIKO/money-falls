import type { BillKind } from '@game/shared/config/banknote';

export const ROUND_DURATION_MS = 60_000;

export interface RoundWaveConfig {
  startMs: number;
  intervalMs: number;
  positionsPx: readonly number[];
  kinds: readonly BillKind[];
}

export const ROUND_WAVE_CONFIG: readonly RoundWaveConfig[] = [
  {
    startMs: 0,
    intervalMs: 2_200,
    positionsPx: [160, 420, 680, 900],
    kinds: ['small', 'medium', 'small', 'large'],
  },
  {
    startMs: 14_000,
    intervalMs: 2_000,
    positionsPx: [160, 420, 680, 900, 320],
    kinds: ['medium', 'small', 'large', 'small', 'medium'],
  },
  {
    startMs: 30_000,
    intervalMs: 1_600,
    positionsPx: [130, 360, 600, 840, 980, 240, 500, 760],
    kinds: ['small', 'large', 'medium', 'small', 'medium', 'large', 'small', 'medium'],
  },
  {
    startMs: 48_000,
    intervalMs: 1_000,
    positionsPx: [120, 330, 540, 750, 960, 220, 430, 640, 850, 180, 470, 780],
    kinds: ['large', 'small', 'medium', 'small', 'large', 'medium', 'small', 'medium', 'large', 'small', 'medium', 'small'],
  },
];
