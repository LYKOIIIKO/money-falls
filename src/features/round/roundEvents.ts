import type { RoundState } from './roundState';

type EventMap = {
  ready: undefined;
  start: undefined;
  retry: undefined;
  pause: undefined;
  resume: undefined;
  paused: RoundState;
  score: RoundState;
  tick: RoundState;
  finished: RoundState;
};
type Listener<T> = (payload: T) => void;

class RoundEventBus {
  private readonly listeners: Partial<Record<keyof EventMap, Set<Listener<unknown>>>> = {};

  on<K extends keyof EventMap>(event: K, listener: Listener<EventMap[K]>): () => void {
    const set = (this.listeners[event] ??= new Set()) as Set<Listener<EventMap[K]>>;
    set.add(listener);
    return () => set.delete(listener);
  }

  emit<K extends keyof EventMap>(event: K, payload: EventMap[K]): void {
    const set = this.listeners[event] as Set<Listener<EventMap[K]>> | undefined;
    set?.forEach((listener) => listener(payload));
  }
}

export const roundEvents = new RoundEventBus();
