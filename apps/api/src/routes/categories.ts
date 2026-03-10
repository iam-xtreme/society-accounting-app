import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { CategoryRepository } from '../repositories/CategoryRepository';
import { ALL_SOCIETY_ROLES, ADMIN_ONLY } from '../utils/roles';
import { errors } from '../utils/errors';

const createBody = z.object({
  name: z.string().min(1).max(100),
  type: z.enum(['income', 'expense']),
});

const updateBody = z.object({
  name: z.string().min(1).max(100).optional(),
  type: z.enum(['income', 'expense']).optional(),
});

const categoryRoutes: FastifyPluginAsync = async (fastify) => {
  const repo = new CategoryRepository(fastify.db);

  fastify.addHook('preHandler', fastify.authenticate);

  fastify.get<{ Params: { societyId: string }; Querystring: { sortBy?: string; sortOrder?: string } }>(
    '/',
    { preHandler: [fastify.requireSocietyRole(ALL_SOCIETY_ROLES)] },
    async (request, reply) => {
      const { sortBy, sortOrder } = request.query;
      const validSortBy = (['name', 'type', 'created_at'] as const).includes(sortBy as any)
        ? (sortBy as 'name' | 'type' | 'created_at')
        : 'type';
      const validSortOrder: 'asc' | 'desc' = sortOrder === 'asc' ? 'asc' : 'desc';
      const data = await repo.list(request.params.societyId, { sortBy: validSortBy, sortOrder: validSortOrder });
      return reply.send({ success: true, data });
    }
  );

  fastify.post<{ Params: { societyId: string } }>(
    '/',
    { preHandler: [fastify.requireSocietyRole(ADMIN_ONLY)] },
    async (request, reply) => {
      const parsed = createBody.safeParse(request.body);
      if (!parsed.success) throw errors.validation(parsed.error.flatten() as Record<string, unknown>);
      const data = await repo.create(request.params.societyId, parsed.data);
      return reply.status(201).send({ success: true, data });
    }
  );

  fastify.patch<{ Params: { societyId: string; catId: string } }>(
    '/:catId',
    { preHandler: [fastify.requireSocietyRole(ADMIN_ONLY)] },
    async (request, reply) => {
      const parsed = updateBody.safeParse(request.body);
      if (!parsed.success) throw errors.validation(parsed.error.flatten() as Record<string, unknown>);
      if (!parsed.data.name && !parsed.data.type) {
        throw errors.validation({ message: 'Nothing to update' });
      }
      const data = await repo.update(request.params.catId, request.params.societyId, parsed.data);
      if (!data) throw errors.notFound('Category', request.params.catId);
      return reply.send({ success: true, data });
    }
  );

  fastify.delete<{ Params: { societyId: string; catId: string } }>(
    '/:catId',
    { preHandler: [fastify.requireSocietyRole(ADMIN_ONLY)] },
    async (request, reply) => {
      await repo.softDelete(request.params.catId, request.params.societyId);
      return reply.status(204).send();
    }
  );
};

export default categoryRoutes;
