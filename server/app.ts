import Fastify, { type FastifyInstance } from 'fastify';
import fastifyStatic from '@fastify/static';
import { registerGuestRecordRoutes } from '@server/http/guestRecordRoutes';
import { createSQLiteGuestRecordStore, type SQLiteDatabase } from '@server/persistence/sqliteGuestRecordStore';

export interface GuestRecordAppOptions {
  database?: SQLiteDatabase;
  databasePath?: string;
  staticRoot?: string;
}

export function createGuestRecordApp(options: GuestRecordAppOptions = {}): FastifyInstance {
  const store = createSQLiteGuestRecordStore({ database: options.database, databasePath: options.databasePath });
  const app = Fastify({ logger: false });
  app.addHook('onClose', async () => store.close());
  registerGuestRecordRoutes(app, store);

  if (options.staticRoot) {
    app.register(fastifyStatic, { root: options.staticRoot, index: false });
    app.get('/', (_request, reply) => reply.sendFile('index.html'));
  }
  return app;
}
