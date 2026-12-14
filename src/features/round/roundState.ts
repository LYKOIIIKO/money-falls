import { ROUND_DURATION_MS } from '../../shared/config/round';

export type RoundStatus = 'idle' | 'playing' | 'paused' | 'finished';
export interface RoundState { status: RoundStatus; elapsedMs: number; score: number; }

export function createRoundState(): RoundState {
  return { status: 'idle', elapsedMs: 0, score: 0 };
}

export function startRound(): RoundState {
  return { status: 'playing', elapsedMs: 0, score: 0 };
}

export function pauseRound(state: RoundState): RoundState {
  if (state.status !== 'playing') return state;
  return { ...state, status: 'paused' };
}

export function resumeRound(state: RoundState): RoundState {
  if (state.status !== 'paused') return state;
  return { ...state, status: 'playing' };
}

export function advanceRound(state: RoundState, elapsedMs: number): RoundState {
  if (state.status !== 'playing') return state;
  const nextElapsedMs = Math.min(ROUND_DURATION_MS, state.elapsedMs + elapsedMs);
  return { ...state, elapsedMs: nextElapsedMs, status: nextElapsedMs >= ROUND_DURATION_MS ? 'finished' : 'playing' };
}

export function collectBill(state: RoundState, value: number): RoundState {
  if (state.status !== 'playing') return state;
  return { ...state, score: state.score + value };
}

export function remainingSeconds(state: RoundState): number {
  return Math.ceil((ROUND_DURATION_MS - state.elapsedMs) / 1000);
}
