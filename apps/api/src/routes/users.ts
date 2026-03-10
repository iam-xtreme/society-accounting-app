import type { FastifyPluginAsync } from 'fastify';
import { UserService } from '../services/UserService';

const userRoutes: FastifyPluginAsync = async (fastify) => {
  const svc = new UserService(fastify.db);
  const preHandler = [fastify.authenticate, fastify.requireAppAdmin];

  // GET /users
  fastify.get<{ Querystring: { page?: number; limit?: number; search?: string; isActive?: string } }>(
    '/',
    { preHandler },
    async (request, reply) => {
      const isActive = request.query.isActive !== undefined
        ? request.query.isActive === 'true'
        : undefined;
      const result = await svc.list({ ...request.query, isActive });
      return reply.send({ success: true, data: result });
    }
  );

  // GET /users/:userId
  fastify.get<{ Params: { userId: string } }>(
    '/:userId',
    { preHandler },
    async (request, reply) => {
      const user = await svc.getById(request.params.userId);
      return reply.send({ success: true, data: user });
    }
  );

  // PATCH /users/:userId
  fastify.patch<{
    Params: { userId: string };
    Body: { name?: string; isActive?: boolean };
  }>(
    '/:userId',
    { preHandler },
    async (request, reply) => {
      const user = await svc.update(request.params.userId, request.body);
      return reply.send({ success: true, data: user });
    }
  );

  // DELETE /users/:userId — soft deactivate
  fastify.delete<{ Params: { userId: string } }>(
    '/:userId',
    { preHandler },
    async (request, reply) => {
      await svc.deactivate(request.params.userId);
      return reply.status(204).send();
    }
  );
};

export default userRoutes;
