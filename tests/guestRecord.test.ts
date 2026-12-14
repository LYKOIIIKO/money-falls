import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createGuestRecordClient, GUEST_ID_STORAGE_KEY } from '../src/features/record/guestRecord';

function createStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => values.delete(key),
    setItem: (key, value) => values.set(key, value),
  };
}

describe('guest record browser seam', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createStorage());
    vi.stubGlobal('crypto', { randomUUID: () => 'guest-123' });
  });

  it('keeps one guest id in browser storage', () => {
    const first = createGuestRecordClient(() => Promise.resolve(new Response()));
    const second = createGuestRecordClient(() => Promise.resolve(new Response()));

    expect(first.guestId()).toBe('guest-123');
    expect(second.guestId()).toBe('guest-123');
    expect(localStorage.getItem(GUEST_ID_STORAGE_KEY)).toBe('guest-123');
  });

  it('sends a completed score and returns the server-confirmed record', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ guestId: 'guest-123', record: 10 }));
    const client = createGuestRecordClient(fetchMock);

    await expect(client.saveScore(10)).resolves.toEqual({ guestId: 'guest-123', record: 10 });
    expect(fetchMock).toHaveBeenCalledWith('/api/guest/record', expect.objectContaining({ method: 'POST' }));
  });

  it('reports an unavailable server to the caller for retry', async () => {
    const client = createGuestRecordClient(vi.fn().mockResolvedValue(new Response('down', { status: 503 })));

    await expect(client.saveScore(10)).rejects.toThrow('Не удалось сохранить рекорд');
  });
});
