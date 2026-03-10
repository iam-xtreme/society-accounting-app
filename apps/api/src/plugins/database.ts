import fp from 'fastify-plugin';
import type { FastifyPluginAsync } from 'fastify';
import { PostgresAdapter } from '../adapters/db/PostgresAdapter';
import type { IDbAdapter } from '../adapters/db/IDbAdapter';
import { config } from '../config';

declare module 'fastify' {
  interface FastifyInstance {
    db: IDbAdapter;
  }
}

const databasePlugin: FastifyPluginAsync = async (fastify) => {
  let adapter: IDbAdapter;

  if (config.DB_ADAPTER === 'postgres') {
    adapter = new PostgresAdapter(config.DATABASE_URL);
  } else {
    // Supabase adapter uses same PostgreSQL connection string under the hood
    adapter = new PostgresAdapter(config.DATABASE_URL);
  }

  fastify.decorate('db', adapter);

  fastify.addHook('onClose', async () => {
    await adapter.close();
  });
};

export default fp(databasePlugin, { name: 'database' });
