import type { FastifyPluginAsync } from 'fastify';

const categoryRoutes: FastifyPluginAsync = async (fastify) => {
  const allRoles = ['society_admin', 'member', 'auditor'] as const;
  const adminOnly = ['society_admin'] as const;

  fastify.addHook('preHandler', fastify.authenticate);

  fastify.get<{ Params: { societyId: string } }>(
    '/',
    { preHandler: [fastify.requireSocietyRole([...allRoles])] },
    async (request, reply) => {
      const rows = await fastify.db.query(
        `SELECT * FROM transaction_categories
         WHERE society_id = $1 AND is_active = true ORDER BY type, name`,
        [request.params.societyId]
      );
      return reply.send({ success: true, data: rows });
    }
  );

  fastify.post<{ Params: { societyId: string }; Body: { name: string; type: 'income' | 'expense' } }>(
    '/',
    { preHandler: [fastify.requireSocietyRole([...adminOnly])] },
    async (request, reply) => {
      const { name, type } = request.body;
      const row = await fastify.db.queryOne(
        `INSERT INTO transaction_categories (society_id, name, type)
         VALUES ($1, $2, $3)
         ON CONFLICT (society_id, name) DO UPDATE SET is_active = true, type = EXCLUDED.type
         RETURNING *`,
        [request.params.societyId, name, type]
      );
      return reply.status(201).send({ success: true, data: row });
    }
  );

  fastify.patch<{ Params: { societyId: string; catId: string }; Body: { name?: string; type?: string } }>(
    '/:catId',
    { preHandler: [fastify.requireSocietyRole([...adminOnly])] },
    async (request, reply) => {
      const { name, type } = request.body;
      const sets: string[] = [];
      const values: unknown[] = [];
      let i = 1;
      if (name) { sets.push(`name = $${i++}`); values.push(name); }
      if (type) { sets.push(`type = $${i++}`); values.push(type); }
      if (!sets.length) return reply.status(400).send({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Nothing to update' } });
      values.push(request.params.catId, request.params.societyId);
      const row = await fastify.db.queryOne(
        `UPDATE transaction_categories SET ${sets.join(', ')} WHERE id = $${i} AND society_id = $${i + 1} RETURNING *`,
        values
      );
      return reply.send({ success: true, data: row });
    }
  );

  fastify.delete<{ Params: { societyId: string; catId: string } }>(
    '/:catId',
    { preHandler: [fastify.requireSocietyRole([...adminOnly])] },
    async (request, reply) => {
      await fastify.db.execute(
        `UPDATE transaction_categories SET is_active = false WHERE id = $1 AND society_id = $2`,
        [request.params.catId, request.params.societyId]
      );
      return reply.status(204).send();
    }
  );
};

export default categoryRoutes;
