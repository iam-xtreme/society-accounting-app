import type { FastifyPluginAsync } from 'fastify';
import { DocumentService } from '../services/DocumentService';
import { errors } from '../utils/errors';
import { ALLOWED_MIME_TYPES } from '@society-app/shared';

const documentRoutes: FastifyPluginAsync = async (fastify) => {
  // TODO: type storage plugin properly
  const svc = new DocumentService(fastify.db, fastify.storage as any);

  // POST /societies/:societyId/transactions/:txId/documents
  fastify.post<{ Params: { societyId: string; txId: string } }>(
    '/:societyId/transactions/:txId/documents',
    { preHandler: [fastify.authenticate, fastify.requireSocietyRole(['society_admin'])] },
    async (req, reply) => {
      const data = await req.file();
      if (!data) return reply.status(400).send({ success: false, error: { code: 'BAD_REQUEST', message: 'No file uploaded' } });

      if (!(ALLOWED_MIME_TYPES as readonly string[]).includes(data.mimetype)) {
        return reply.status(422).send({ success: false, error: { code: 'INVALID_FILE_TYPE', message: `Allowed types: ${ALLOWED_MIME_TYPES.join(', ')}` } });
      }

      // Get transaction date for folder organization
      const txnRow = await fastify.db.queryOne<{ transaction_date: string }>(
        'SELECT transaction_date FROM transactions WHERE id = $1 AND society_id = $2 AND deleted_at IS NULL',
        [req.params.txId, req.params.societyId]
      );
      if (!txnRow) throw errors.notFound('Transaction', req.params.txId);

      const docCount = await fastify.db.queryOne<{ count: string }>(
        'SELECT COUNT(*) as count FROM documents WHERE transaction_id = $1',
        [req.params.txId]
      );
      if (parseInt(docCount!.count, 10) >= 10) {
        return reply.status(422).send({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Maximum 10 documents per transaction' } });
      }

      const buffer = await data.toBuffer();
      const doc = await svc.upload({
        transactionId: req.params.txId,
        societyId: req.params.societyId,
        transactionDate: txnRow.transaction_date,
        fileName: data.filename,
        mimeType: data.mimetype,
        buffer,
        uploadedByUserId: req.user.id,
        ipAddress: req.ip,
      });
      return reply.status(201).send({ success: true, data: doc });
    }
  );

  // GET /societies/:societyId/documents/:docId
  fastify.get<{ Params: { societyId: string; docId: string } }>(
    '/:societyId/documents/:docId',
    { preHandler: [fastify.authenticate, fastify.requireSocietyRole(['society_admin', 'auditor'])] },
    async (req, reply) => {
      const doc = await svc.getById(req.params.docId, req.params.societyId);
      return reply.send({ success: true, data: doc });
    }
  );

  // DELETE /societies/:societyId/documents/:docId
  fastify.delete<{ Params: { societyId: string; docId: string } }>(
    '/:societyId/documents/:docId',
    { preHandler: [fastify.authenticate, fastify.requireSocietyRole(['society_admin'])] },
    async (req, reply) => {
      await svc.delete(req.params.docId, req.params.societyId, req.user.id);
      return reply.status(204).send();
    }
  );
};

export default documentRoutes;
