import Fastify from 'fastify';
import fastifyCookie from '@fastify/cookie';
import fastifyCors from '@fastify/cors';
import fastifyHelmet from '@fastify/helmet';
import fastifyMultipart from '@fastify/multipart';
import fastifyRateLimit from '@fastify/rate-limit';
import { config } from './config';
import { AppError } from './utils/errors';
import databasePlugin from './plugins/database';
import authPlugin from './plugins/auth';
import rbacPlugin from './plugins/rbac';
import storagePlugin from './plugins/storage';
import healthRoutes from './routes/health';
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
import transactionRoutes from './routes/transactions';
import categoryRoutes from './routes/categories';
import dashboardRoutes from './routes/dashboard';
import societyRoutes from './routes/societies';
import memberRoutes from './routes/members';
import documentRoutes from './routes/documents';
import reportRoutes from './routes/reports';
import auditRoutes from './routes/audit';

export async function buildApp() {
  const fastify = Fastify({
    logger: {
      level: config.LOG_LEVEL,
      ...(config.NODE_ENV === 'development' && {
        transport: { target: 'pino-pretty', options: { colorize: true } },
      }),
    },
  });

  // Core plugins
  await fastify.register(fastifyHelmet);
  await fastify.register(fastifyCors, {
    origin: config.CORS_ORIGIN,
    credentials: true,
  });
  await fastify.register(fastifyCookie);
  await fastify.register(fastifyMultipart, {
    limits: { fileSize: config.MAX_UPLOAD_SIZE_MB * 1024 * 1024 },
  });
  await fastify.register(fastifyRateLimit, {
    max: 100,
    timeWindow: '1 minute',
  });

  // App plugins
  await fastify.register(databasePlugin);
  await fastify.register(storagePlugin);
  await fastify.register(authPlugin);
  await fastify.register(rbacPlugin);

  // Routes — register under /api/v1
  await fastify.register(healthRoutes);
  await fastify.register(authRoutes, { prefix: '/api/v1/auth' });
  await fastify.register(userRoutes, { prefix: '/api/v1/users' });

  await fastify.register(transactionRoutes, { prefix: '/api/v1/societies/:societyId/transactions' });
  await fastify.register(categoryRoutes, { prefix: '/api/v1/societies/:societyId/categories' });
  await fastify.register(dashboardRoutes, { prefix: '/api/v1/societies/:societyId/dashboard' });

  await fastify.register(societyRoutes, { prefix: '/api/v1/societies' });
  await fastify.register(memberRoutes, { prefix: '/api/v1/societies' });
  await fastify.register(documentRoutes, { prefix: '/api/v1/societies' });
  await fastify.register(reportRoutes, { prefix: '/api/v1/societies' });
  await fastify.register(auditRoutes, { prefix: '/api/v1/audit-logs' });

  // Error handler
  fastify.setErrorHandler((error, _request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        success: false,
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
        },
      });
    }

    fastify.log.error(error, 'Unhandled error');
    return reply.status(500).send({
      success: false,
      error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' },
    });
  });

  return fastify;
}
