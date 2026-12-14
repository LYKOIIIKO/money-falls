export const GUEST_ID_STORAGE_KEY = 'money-falls.guest-id';

export interface GuestRecord { guestId: string; record: number; }
export type FetchLike = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

function getOrCreateGuestId(): string {
  const existing = localStorage.getItem(GUEST_ID_STORAGE_KEY);
  if (existing) return existing;
  const guestId = crypto.randomUUID();
  localStorage.setItem(GUEST_ID_STORAGE_KEY, guestId);
  return guestId;
}

export function createGuestRecordClient(fetcher: FetchLike = fetch) {
  const guestId = getOrCreateGuestId();

  return {
    guestId: () => guestId,
    async loadRecord(): Promise<GuestRecord> {
      const response = await fetcher(`/api/guest/record?guestId=${encodeURIComponent(guestId)}`);
      if (!response.ok) throw new Error('Не удалось загрузить рекорд');
      return response.json() as Promise<GuestRecord>;
    },
    async saveScore(score: number): Promise<GuestRecord> {
      const response = await fetcher('/api/guest/record', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ guestId, score }),
      });
      if (!response.ok) throw new Error('Не удалось сохранить рекорд');
      return response.json() as Promise<GuestRecord>;
    },
  };
}
