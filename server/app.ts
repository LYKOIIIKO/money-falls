import Fastify, { type FastifyInstance } from 'fastify';
import fastifyStatic from '@fastify/static';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createRequire } from 'node:module';

const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as typeof import('node:sqlite');
type SQLiteDatabase = InstanceType<typeof DatabaseSync>;

const GUEST_ID_PATTERN = /^[A-Za-z0-9-]{1,80}$/;
const MAX_SCORE = 1_000_000;

export interface GuestRecordAppOptions { database?: SQLiteDatabase; staticRoot?: string; }
type RecordPayload = { guestId?: unknown; score?: unknown };

function prepareDatabase(database: SQLiteDatabase): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS guest_records (
      guest_id TEXT PRIMARY KEY,
      record INTEGER NOT NULL CHECK (record >= 0)
    ) STRICT
  `);
}

function validGuestId(value: unknown): value is string {
  return typeof value === 'string' && GUEST_ID_PATTERN.test(value);
}

function validScore(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= MAX_SCORE;
}

function readRecord(database: SQLiteDatabase, guestId: string): number {
  const row = database.prepare('SELECT record FROM guest_records WHERE guest_id = ?').get(guestId) as { record?: number } | undefined;
  return row?.record ?? 0;
}

export function createGuestRecordApp(options: GuestRecordAppOptions = {}): FastifyInstance {
  const databasePath = process.env.MONEY_FALLS_DB ?? '.data/money-falls.sqlite';
  if (!options.database) mkdirSync(dirname(databasePath), { recursive: true });
  const database = options.database ?? new DatabaseSync(databasePath);
  prepareDatabase(database);
  const app = Fastify({ logger: false });

  if (options.staticRoot) {
    app.register(fastifyStatic, { root: options.staticRoot, wildcard: false, index: false });
    app.get('/', (_request, reply) => reply.sendFile('index.html'));
  }

  app.get<{ Querystring: { guestId?: string } }>('/api/guest/record', async (request, reply) => {
    if (!validGuestId(request.query.guestId)) return reply.code(400).send({ error: 'Некорректный идентификатор гостя' });
    return { guestId: request.query.guestId, record: readRecord(database, request.query.guestId) };
  });

  app.post<{ Body: RecordPayload }>('/api/guest/record', async (request, reply) => {
    const { guestId, score } = request.body ?? {};
    if (!validGuestId(guestId) || !validScore(score)) return reply.code(400).send({ error: 'Некорректный рекорд' });
    const row = database.prepare(`
      INSERT INTO guest_records (guest_id, record) VALUES (?, ?)
      ON CONFLICT(guest_id) DO UPDATE SET record = MAX(record, excluded.record)
      RETURNING record
    `).get(guestId, score) as { record: number };
    return { guestId, record: row.record };
  });

  return app;
}
