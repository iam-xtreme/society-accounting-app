import type { FastifyPluginAsync } from 'fastify';
import { TransactionService } from '../services/TransactionService';
import type { CreateTransactionDto, UpdateTransactionDto, TransactionFilters } from '@society-app/shared';
import { ALL_SOCIETY_ROLES, ADMIN_ONLY } from '../utils/roles';

const transactionRoutes: FastifyPluginAsync = async (fastify) => {
  const svc = new TransactionService(fastify.db, fastify.storage, fastify.log);

  fastify.addHook('preHandler', fastify.authenticate);

  // GET /societies/:societyId/transactions
  fastify.get<{ Params: { societyId: string }; Querystring: TransactionFilters }>(
    '/',
    { preHandler: [fastify.requireSocietyRole(ALL_SOCIETY_ROLES)] },
    async (request, reply) => {
      const result = await svc.list(request.params.societyId, request.query);
      return reply.send({ success: true, data: result });
    }
  );

  // GET /societies/:societyId/transactions/:txId
  fastify.get<{ Params: { societyId: string; txId: string } }>(
    '/:txId',
    { preHandler: [fastify.requireSocietyRole(ALL_SOCIETY_ROLES)] },
    async (request, reply) => {
      const txn = await svc.getById(request.params.txId, request.params.societyId);
      return reply.send({ success: true, data: txn });
    }
  );

  // POST /societies/:societyId/transactions
  // Accepts either multipart/form-data (with optional file attachment) or application/json
  fastify.post<{ Params: { societyId: string }; Body: CreateTransactionDto }>(
    '/',
    { preHandler: [fastify.requireSocietyRole(ADMIN_ONLY)] },
    async (request, reply) => {
      let dto: CreateTransactionDto | undefined;
      let file: { buffer: Buffer; filename: string; mimetype: string } | undefined;

      const contentType = request.headers['content-type'] ?? '';
      if (contentType.includes('multipart/form-data')) {
        const parts = request.parts();
        for await (const part of parts) {
          if (part.type === 'field' && part.fieldname === 'data') {
            try {
              dto = JSON.parse(part.value as string) as CreateTransactionDto;
            } catch {
              return reply.status(422).send({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid JSON in data field' } });
            }
          } else if (part.type === 'file') {
            const chunks: Buffer[] = [];
            for await (const chunk of part.file) chunks.push(chunk);
            file = { buffer: Buffer.concat(chunks), filename: part.filename, mimetype: part.mimetype };
          }
        }
      } else {
        // Regular JSON body
        dto = request.body;
      }

      if (!dto) {
        return reply.status(422).send({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Missing transaction data' } });
      }

      const txn = await svc.create(dto, request.params.societyId, request.user.id, file, request.ip);
      return reply.status(201).send({ success: true, data: txn });
    }
  );

  // PATCH /societies/:societyId/transactions/:txId
  fastify.patch<{ Params: { societyId: string; txId: string }; Body: UpdateTransactionDto }>(
    '/:txId',
    { preHandler: [fastify.requireSocietyRole(ADMIN_ONLY)] },
    async (request, reply) => {
      const txn = await svc.update(request.params.txId, request.params.societyId, request.body, request.user.id, request.ip);
      return reply.send({ success: true, data: txn });
    }
  );

  // DELETE /societies/:societyId/transactions/:txId
  fastify.delete<{ Params: { societyId: string; txId: string } }>(
    '/:txId',
    { preHandler: [fastify.requireSocietyRole(ADMIN_ONLY)] },
    async (request, reply) => {
      await svc.delete(request.params.txId, request.params.societyId, request.user.id, request.ip);
      return reply.status(204).send();
    }
  );
};

export default transactionRoutes;
