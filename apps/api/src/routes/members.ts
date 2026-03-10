import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { SocietyRepository } from '../repositories/SocietyRepository';
import { UserRepository } from '../repositories/UserRepository';
import { errors } from '../utils/errors';
import { ADMIN_ONLY, ADMIN_AND_AUDITOR } from '../utils/roles';

const ROLE_VALUES = ['society_admin', 'member', 'auditor'] as const;

const addMemberBody = z.object({
  email: z.string().email(),
  role: z.enum(ROLE_VALUES),
});

const updateRoleBody = z.object({
  role: z.enum(ROLE_VALUES),
});

const memberRoutes: FastifyPluginAsync = async (fastify) => {
  const repo = new SocietyRepository(fastify.db);
  const userRepo = new UserRepository(fastify.db);

  fastify.get<{ Params: { societyId: string }; Querystring: { page?: string; limit?: string } }>(
    '/:societyId/members',
    { preHandler: [fastify.authenticate, fastify.requireSocietyRole(ADMIN_AND_AUDITOR)] },
    async (req, reply) => {
      const page = Math.max(1, parseInt(req.query.page ?? '1', 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit ?? '50', 10) || 50));
      const result = await repo.getMembers(req.params.societyId, { page, limit });
      return reply.send({ success: true, data: result });
    }
  );

  fastify.post<{ Params: { societyId: string } }>(
    '/:societyId/members',
    { preHandler: [fastify.authenticate, fastify.requireSocietyRole(ADMIN_ONLY)] },
    async (req, reply) => {
      const parsed = addMemberBody.safeParse(req.body);
      if (!parsed.success) throw errors.validation(parsed.error.flatten() as Record<string, unknown>);

      const user = await userRepo.findByEmail(parsed.data.email);
      if (!user || !user.isActive) throw errors.notFound('User with that email');

      await repo.addMember(req.params.societyId, user.id, parsed.data.role);
      return reply.status(201).send({ success: true, data: { message: 'Member added' } });
    }
  );

  fastify.patch<{ Params: { societyId: string; userId: string } }>(
    '/:societyId/members/:userId',
    { preHandler: [fastify.authenticate, fastify.requireSocietyRole(ADMIN_ONLY)] },
    async (req, reply) => {
      const parsed = updateRoleBody.safeParse(req.body);
      if (!parsed.success) throw errors.validation(parsed.error.flatten() as Record<string, unknown>);
      await repo.updateMemberRole(req.params.societyId, req.params.userId, parsed.data.role);
      return reply.send({ success: true, data: { message: 'Role updated' } });
    }
  );

  fastify.delete<{ Params: { societyId: string; userId: string } }>(
    '/:societyId/members/:userId',
    { preHandler: [fastify.authenticate, fastify.requireSocietyRole(ADMIN_ONLY)] },
    async (req, reply) => {
      await repo.removeMember(req.params.societyId, req.params.userId);
      return reply.status(204).send();
    }
  );
};

export default memberRoutes;
