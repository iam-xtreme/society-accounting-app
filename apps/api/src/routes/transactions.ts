import type { FastifyPluginAsync } from 'fastify';
import { TransactionService } from '../services/TransactionService';
import type { CreateTransactionDto, UpdateTransactionDto, TransactionFilters } from '@society-app/shared';

const transactionRoutes: FastifyPluginAsync = async (fastify) => {
  const allRoles = ['society_admin', 'member', 'auditor'] as const;
  const adminOnly = ['society_admin'] as const;

  fastify.addHook('preHandler', fastify.authenticate);

  // GET /societies/:societyId/transactions
  fastify.get<{ Params: { societyId: string }; Querystring: TransactionFilters }>(
    '/',
    { preHandler: [fastify.requireSocietyRole([...allRoles])] },
    async (request, reply) => {
      const svc = new TransactionService(fastify.db, fastify.storage, fastify.log);
      const result = await svc.list(request.params.societyId, request.query);
      return reply.send({ success: true, data: result });
    }
  );

  // GET /societies/:societyId/transactions/:txId
  fastify.get<{ Params: { societyId: string; txId: string } }>(
    '/:txId',
    { preHandler: [fastify.requireSocietyRole([...allRoles])] },
    async (request, reply) => {
      const svc = new TransactionService(fastify.db, fastify.storage, fastify.log);
      const txn = await svc.getById(request.params.txId, request.params.societyId);
      return reply.send({ success: true, data: txn });
    }
  );

  // POST /societies/:societyId/transactions
  // Accepts either multipart/form-data (with optional file attachment) or application/json
  fastify.post<{ Params: { societyId: string }; Body: CreateTransactionDto }>(
    '/',
    { preHandler: [fastify.requireSocietyRole([...adminOnly])] },
    async (request, reply) => {
      const svc = new TransactionService(fastify.db, fastify.storage, fastify.log);
      let dto: CreateTransactionDto | undefined;
      let file: { buffer: Buffer; filename: string; mimetype: string } | undefined;

      const contentType = request.headers['content-type'] ?? '';
      if (contentType.includes('multipart/form-data')) {
        const parts = request.parts();
        for await (const part of parts) {
          if (part.type === 'field' && part.fieldname === 'data') {
            dto = JSON.parse(part.value as string);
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
    { preHandler: [fastify.requireSocietyRole([...adminOnly])] },
    async (request, reply) => {
      const svc = new TransactionService(fastify.db, fastify.storage, fastify.log);
      const txn = await svc.update(request.params.txId, request.params.societyId, request.body, request.user.id, request.ip);
      return reply.send({ success: true, data: txn });
    }
  );

  // DELETE /societies/:societyId/transactions/:txId
  fastify.delete<{ Params: { societyId: string; txId: string } }>(
    '/:txId',
    { preHandler: [fastify.requireSocietyRole([...adminOnly])] },
    async (request, reply) => {
      const svc = new TransactionService(fastify.db, fastify.storage, fastify.log);
      await svc.delete(request.params.txId, request.params.societyId, request.user.id, request.ip);
      return reply.status(204).send();
    }
  );
};

export default transactionRoutes;
