import { describe, expect, it } from 'vitest';
import { advanceRound, collectBill, remainingSeconds, startRound } from '../src/features/round/roundState';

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
});
