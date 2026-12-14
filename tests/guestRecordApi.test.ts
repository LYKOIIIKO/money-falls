import { afterEach, describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { createGuestRecordApp } from '../server/app';

const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as typeof import('node:sqlite');

describe('guest record HTTP seam', () => {
let database: InstanceType<typeof DatabaseSync> | undefined;

  afterEach(async () => {
    database?.close();
    database = undefined;
  });

  async function app() {
    database = new DatabaseSync(':memory:');
    const server = createGuestRecordApp({ database });
    await server.ready();
    return server;
  }

  it('creates a guest record and returns it on the next request', async () => {
    const server = await app();

    const saved = await server.inject({ method: 'POST', url: '/api/guest/record', payload: { guestId: 'guest-1', score: 10 } });
    const loaded = await server.inject({ method: 'GET', url: '/api/guest/record?guestId=guest-1' });

    expect(saved.statusCode).toBe(200);
    expect(saved.json()).toEqual({ guestId: 'guest-1', record: 10 });
    expect(loaded.json()).toEqual({ guestId: 'guest-1', record: 10 });
    await server.close();
  });

  it('keeps the best score when a worse score is submitted', async () => {
    const server = await app();
    await server.inject({ method: 'POST', url: '/api/guest/record', payload: { guestId: 'guest-1', score: 10 } });

    const worse = await server.inject({ method: 'POST', url: '/api/guest/record', payload: { guestId: 'guest-1', score: 4 } });

    expect(worse.json()).toEqual({ guestId: 'guest-1', record: 10 });
    await server.close();
  });

  it('rejects invalid scores and guest IDs', async () => {
    const server = await app();
    const response = await server.inject({ method: 'POST', url: '/api/guest/record', payload: { guestId: '', score: -1 } });

    expect(response.statusCode).toBe(400);
    await server.close();
  });
});
