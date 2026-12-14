export const GUEST_ID_PATTERN = /^[A-Za-z0-9-]{1,80}$/;
export const MAX_SCORE = 1_000_000;

export interface GuestRecordStore {
  read(guestId: string): number;
  save(guestId: string, score: number): number;
  close(): void;
}

export function validGuestId(value: unknown): value is string {
  return typeof value === 'string' && GUEST_ID_PATTERN.test(value);
}

export function validScore(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= MAX_SCORE;
}

export function readGuestRecord(store: GuestRecordStore, guestId: string): number {
  return store.read(guestId);
}

export function saveGuestRecord(store: GuestRecordStore, guestId: string, score: number): number {
  return store.save(guestId, score);
}
