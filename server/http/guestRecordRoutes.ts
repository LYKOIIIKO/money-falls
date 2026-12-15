import type { FastifyInstance } from 'fastify';
import { readGuestRecord, saveGuestRecord, validGuestId, validScore, type GuestRecordStore } from '@server/domain/guestRecord';

type RecordPayload = { guestId?: unknown; score?: unknown };

export function registerGuestRecordRoutes(app: FastifyInstance, store: GuestRecordStore): void {
  app.get<{ Querystring: { guestId?: string } }>('/api/guest/record', async (request, reply) => {
    if (!validGuestId(request.query.guestId)) return reply.code(400).send({ error: 'Некорректный идентификатор гостя' });
    return { guestId: request.query.guestId, record: readGuestRecord(store, request.query.guestId) };
  });

  app.post<{ Body: RecordPayload }>('/api/guest/record', async (request, reply) => {
    const { guestId, score } = request.body ?? {};
    if (!validGuestId(guestId) || !validScore(score)) return reply.code(400).send({ error: 'Некорректный рекорд' });
    return { guestId, record: saveGuestRecord(store, guestId, score) };
  });
}
