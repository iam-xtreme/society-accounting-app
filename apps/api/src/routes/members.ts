import type { FastifyPluginAsync } from 'fastify';
import { SocietyRepository } from '../repositories/SocietyRepository';
import { errors } from '../utils/errors';
import type { SocietyRole } from '@society-app/shared';

const memberRoutes: FastifyPluginAsync = async (fastify) => {
  const repo = () => new SocietyRepository(fastify.db);

  fastify.get<{ Params: { societyId: string } }>(
    '/:societyId/members',
    { preHandler: [fastify.authenticate, fastify.requireSocietyRole(['society_admin', 'auditor'])] },
    async (req, reply) => {
      const members = await repo().getMembers(req.params.societyId);
      return reply.send({ success: true, data: members });
    }
  );

  fastify.post<{ Params: { societyId: string }; Body: { email: string; role: SocietyRole } }>(
    '/:societyId/members',
    { preHandler: [fastify.authenticate, fastify.requireSocietyRole(['society_admin'])] },
    async (req, reply) => {
      const user = await fastify.db.queryOne<{ id: string }>(
        'SELECT id FROM users WHERE email = $1 AND is_active = true', [req.body.email]
      );
      if (!user) throw errors.notFound('User with that email');
      await repo().addMember(req.params.societyId, user.id, req.body.role);
      return reply.status(201).send({ success: true, data: { message: 'Member added' } });
    }
  );

  fastify.patch<{ Params: { societyId: string; userId: string }; Body: { role: SocietyRole } }>(
    '/:societyId/members/:userId',
    { preHandler: [fastify.authenticate, fastify.requireSocietyRole(['society_admin'])] },
    async (req, reply) => {
      await repo().updateMemberRole(req.params.societyId, req.params.userId, req.body.role);
      return reply.send({ success: true, data: { message: 'Role updated' } });
    }
  );

  fastify.delete<{ Params: { societyId: string; userId: string } }>(
    '/:societyId/members/:userId',
    { preHandler: [fastify.authenticate, fastify.requireSocietyRole(['society_admin'])] },
    async (req, reply) => {
      await repo().removeMember(req.params.societyId, req.params.userId);
      return reply.status(204).send();
    }
  );
};

export default memberRoutes;
