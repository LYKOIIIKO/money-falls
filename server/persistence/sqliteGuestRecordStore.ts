import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createRequire } from 'node:module';
import type { GuestRecordStore } from '@server/domain/guestRecord';
import { DEFAULT_DATABASE_PATH } from '@server/config';

const { DatabaseSync } = createRequire(import.meta.url)('node:sqlite') as typeof import('node:sqlite');
export type SQLiteDatabase = InstanceType<typeof DatabaseSync>;

export interface SQLiteStoreOptions {
  database?: SQLiteDatabase;
  databasePath?: string;
}

function prepareDatabase(database: SQLiteDatabase): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS guest_records (
      guest_id TEXT PRIMARY KEY,
      record INTEGER NOT NULL CHECK (record >= 0)
    ) STRICT
  `);
}

export function createSQLiteGuestRecordStore(options: SQLiteStoreOptions = {}): GuestRecordStore {
  const databasePath = options.databasePath ?? DEFAULT_DATABASE_PATH;
  const ownsDatabase = !options.database;
  if (ownsDatabase) mkdirSync(dirname(databasePath), { recursive: true });
  const database = options.database ?? new DatabaseSync(databasePath);
  prepareDatabase(database);
  return {
    read(guestId) {
      const row = database.prepare('SELECT record FROM guest_records WHERE guest_id = ?').get(guestId) as { record?: number } | undefined;
      return row?.record ?? 0;
    },
    save(guestId, score) {
      const row = database.prepare(`
        INSERT INTO guest_records (guest_id, record) VALUES (?, ?)
        ON CONFLICT(guest_id) DO UPDATE SET record = MAX(record, excluded.record)
        RETURNING record
      `).get(guestId, score) as { record: number };
      return row.record;
    },
    close() {
      if (ownsDatabase) database.close();
    },
  };
}
