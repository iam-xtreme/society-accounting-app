import type { FastifyPluginAsync } from 'fastify';
import { SocietyRepository } from '../repositories/SocietyRepository';
import { DriveService } from '../services/DriveService';
import { errors } from '../utils/errors';

const societyRoutes: FastifyPluginAsync = async (fastify) => {
  // POST /societies — App Admin creates a society
  fastify.post<{ Body: { name: string; registrationNumber?: string; address?: string } }>(
    '/',
    { preHandler: [fastify.authenticate, fastify.requireAppAdmin] },
    async (req, reply) => {
      const repo = new SocietyRepository(fastify.db);
      const society = await repo.create(req.body);
      return reply.status(201).send({ success: true, data: society });
    }
  );

  // GET /societies/:societyId
  fastify.get<{ Params: { societyId: string } }>(
    '/:societyId',
    { preHandler: [fastify.authenticate, fastify.requireSocietyRole(['society_admin', 'member', 'auditor'])] },
    async (req, reply) => {
      const repo = new SocietyRepository(fastify.db);
      const society = await repo.findById(req.params.societyId);
      if (!society) throw errors.notFound('Society', req.params.societyId);
      return reply.send({ success: true, data: society });
    }
  );

  // PATCH /societies/:societyId
  fastify.patch<{ Params: { societyId: string }; Body: { name?: string; registrationNumber?: string; address?: string } }>(
    '/:societyId',
    { preHandler: [fastify.authenticate, fastify.requireSocietyRole(['society_admin'])] },
    async (req, reply) => {
      const repo = new SocietyRepository(fastify.db);
      const society = await repo.update(req.params.societyId, req.body);
      if (!society) throw errors.notFound('Society', req.params.societyId);
      return reply.send({ success: true, data: society });
    }
  );

  // GET /societies/:societyId/drive/auth-url
  fastify.get<{ Params: { societyId: string } }>(
    '/:societyId/drive/auth-url',
    { preHandler: [fastify.authenticate, fastify.requireSocietyRole(['society_admin'])] },
    async (req, reply) => {
      const driveSvc = new DriveService(fastify.db, fastify.storage as any);
      const url = driveSvc.getDriveAuthUrl(req.params.societyId);
      return reply.send({ success: true, data: { url } });
    }
  );

  // POST /societies/:societyId/drive/callback
  fastify.post<{ Params: { societyId: string }; Body: { code: string } }>(
    '/:societyId/drive/callback',
    { preHandler: [fastify.authenticate, fastify.requireSocietyRole(['society_admin'])] },
    async (req, reply) => {
      const driveSvc = new DriveService(fastify.db, fastify.storage as any);
      await driveSvc.linkDrive(req.params.societyId, req.body.code);
      return reply.send({ success: true, data: { message: 'Google Drive linked successfully' } });
    }
  );
};

export default societyRoutes;
