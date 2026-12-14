import { describe, expect, it } from 'vitest';
import { advanceRound, collectBill, pauseRound, remainingSeconds, resumeRound, startRound } from '../src/features/round/roundState';
import { getScheduledSpawnsBetween, ROUND_SPAWN_SCHEDULE } from '../src/features/round/roundSchedule';

describe('round state at the browser game seam', () => {
  it('starts a fresh 60-second attempt', () => {
    expect(startRound()).toEqual({ status: 'playing', elapsedMs: 0, score: 0 });
  });
  it('finishes exactly at 60 seconds and reports no time left', () => {
    const finished = advanceRound(startRound(), 60_000);
    expect(finished.status).toBe('finished');
    expect(remainingSeconds(finished)).toBe(0);
  });
  it('adds one point when the small bill is collected', () => {
    expect(collectBill(startRound(), 1).score).toBe(1);
  });
  it('ignores collection after the round ends', () => {
    const finished = advanceRound(startRound(), 60_000);
    expect(collectBill(finished, 1).score).toBe(0);
  });

  it('freezes elapsed time while paused and resumes from the saved moment', () => {
    const paused = pauseRound(advanceRound(startRound(), 12_345));

    expect(paused).toEqual({ status: 'paused', elapsedMs: 12_345, score: 0 });
    expect(advanceRound(paused, 30_000)).toEqual(paused);
    expect(resumeRound(paused)).toEqual({ status: 'playing', elapsedMs: 12_345, score: 0 });
  });

  it('keeps a rest between each wave', () => {
    const spawnTimes = ROUND_SPAWN_SCHEDULE.map((spawn) => spawn.elapsedMs);
    expect(spawnTimes).toContain(6_600);
    expect(spawnTimes).not.toContain(8_000);
    expect(spawnTimes).toContain(14_000);
    expect(spawnTimes).not.toContain(24_000);
    expect(spawnTimes).toContain(30_000);
    expect(spawnTimes).not.toContain(43_000);
    expect(spawnTimes).toContain(48_000);
  });

  it('makes the final wave denser than the opening wave', () => {
    const opening = getScheduledSpawnsBetween(0, 8_000).length;
    const final = getScheduledSpawnsBetween(48_000, 60_000).length;
    expect(final).toBeGreaterThan(opening);
  });

  it('returns the same spawn time, position, and bill kind on every attempt', () => {
    expect(getScheduledSpawnsBetween(14_000, 24_000)).toEqual([
      { elapsedMs: 14_000, x: 160, kind: 'medium' },
      { elapsedMs: 16_000, x: 420, kind: 'small' },
      { elapsedMs: 18_000, x: 680, kind: 'large' },
      { elapsedMs: 20_000, x: 900, kind: 'small' },
      { elapsedMs: 22_000, x: 320, kind: 'medium' },
    ]);
  });
});
