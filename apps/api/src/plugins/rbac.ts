import fp from 'fastify-plugin';
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import type { SocietyRole } from '@society-app/shared';
import { errors } from '../utils/errors';

declare module 'fastify' {
  interface FastifyInstance {
    requireAppAdmin: (request: FastifyRequest) => Promise<void>;
    requireSocietyRole: (roles: SocietyRole[]) => (request: FastifyRequest) => Promise<void>;
  }
  interface FastifyRequest {
    societyRole?: SocietyRole;
  }
}

const rbacPlugin: FastifyPluginAsync = async (fastify) => {
  fastify.decorate('requireAppAdmin', async (request: FastifyRequest) => {
    if (!request.user?.isAppAdmin) throw errors.forbidden();
  });

  fastify.decorate(
    'requireSocietyRole',
    (roles: SocietyRole[]) => async (request: FastifyRequest) => {
      const societyId = (request.params as Record<string, string>).societyId;
      if (!societyId) throw errors.forbidden();

      const row = await fastify.db.queryOne<{ role: SocietyRole }>(
        `SELECT role FROM user_society_roles
         WHERE user_id = $1 AND society_id = $2`,
        [request.user.id, societyId]
      );

      if (!row || !roles.includes(row.role)) {
        throw errors.forbidden();
      }

      request.societyRole = row.role;
    }
  );
};

export default fp(rbacPlugin, { name: 'rbac', dependencies: ['auth', 'database'] });
