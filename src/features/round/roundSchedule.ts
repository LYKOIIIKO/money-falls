import { ROUND_WAVE_CONFIG } from '@game/shared/config/round';
import type { BillKind } from '@game/shared/config/banknote';

export interface BillSpawn {
  elapsedMs: number;
  x: number;
  kind: BillKind;
}

export const ROUND_SPAWN_SCHEDULE: readonly BillSpawn[] = ROUND_WAVE_CONFIG.flatMap((wave) =>
  wave.positionsPx.map((x, index) => ({
    elapsedMs: wave.startMs + index * wave.intervalMs,
    x,
    kind: wave.kinds[index],
  })),
);

export function getScheduledSpawnsBetween(startInclusiveMs: number, endInclusiveMs: number): BillSpawn[] {
  return ROUND_SPAWN_SCHEDULE.filter(
    (spawn) => spawn.elapsedMs >= startInclusiveMs && spawn.elapsedMs <= endInclusiveMs,
  );
}
