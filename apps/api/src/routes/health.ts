import type { FastifyPluginAsync } from 'fastify';

const healthRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get('/health', async (request, reply) => {
    try {
      await fastify.db.queryOne('SELECT 1');
      return reply.send({ status: 'ok', db: 'connected', uptime: process.uptime() });
    } catch {
      return reply.status(503).send({ status: 'error', db: 'disconnected' });
    }
  });
};

export default healthRoutes;
