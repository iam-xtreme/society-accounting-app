import type { FastifyPluginAsync } from 'fastify';
import { AuditLogRepository } from '../repositories/AuditLogRepository';

const auditRoutes: FastifyPluginAsync = async (fastify) => {
  const repo = new AuditLogRepository(fastify.db);

  fastify.get<{
    Querystring: { societyId?: string; userId?: string; entityType?: string; page?: string; limit?: string };
  }>(
    '/',
    { preHandler: [fastify.authenticate, fastify.requireAppAdmin] },
    async (req, reply) => {
      const { societyId, userId, entityType } = req.query;
      const page = Math.max(1, parseInt(req.query.page ?? '1', 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit ?? '25', 10) || 25));
      const result = await repo.list({ societyId, userId, entityType, page, limit });
      return reply.send({ success: true, data: result });
    }
  );
};

export default auditRoutes;
