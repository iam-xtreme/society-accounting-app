import type { FastifyPluginAsync } from 'fastify';
import { ReportService } from '../services/ReportService';
import type { ReportType } from '@society-app/shared';

const reportRoutes: FastifyPluginAsync = async (fastify) => {
  const svc = new ReportService(fastify.db, fastify.storage as any);

  fastify.post<{ Params: { societyId: string }; Body: { type: ReportType; periodStart: string; periodEnd: string } }>(
    '/:societyId/reports/generate',
    { preHandler: [fastify.authenticate, fastify.requireSocietyRole(['society_admin'])] },
    async (req, reply) => {
      const report = await svc.generate({ ...req.body, societyId: req.params.societyId, generatedByUserId: req.user.id });
      return reply.status(201).send({ success: true, data: report });
    }
  );

  fastify.get<{ Params: { societyId: string }; Querystring: { page?: string; limit?: string } }>(
    '/:societyId/reports',
    { preHandler: [fastify.authenticate, fastify.requireSocietyRole(['society_admin', 'auditor', 'member'])] },
    async (req, reply) => {
      const page = Math.max(1, parseInt(req.query.page ?? '1', 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit ?? '25', 10) || 25));
      const result = await svc.list(req.params.societyId, { page, limit });
      return reply.send({ success: true, data: result });
    }
  );

  fastify.get<{ Params: { societyId: string; reportId: string } }>(
    '/:societyId/reports/:reportId',
    { preHandler: [fastify.authenticate, fastify.requireSocietyRole(['society_admin', 'auditor', 'member'])] },
    async (req, reply) => {
      const report = await svc.getById(req.params.reportId, req.params.societyId);
      return reply.send({ success: true, data: report });
    }
  );
};

export default reportRoutes;
