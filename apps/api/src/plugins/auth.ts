import fp from 'fastify-plugin';
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import jwt from 'jsonwebtoken';
import type { JwtPayload } from '@society-app/shared';
import { config } from '../config';
import { errors } from '../utils/errors';

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest) => Promise<void>;
  }
  interface FastifyRequest {
    user: { id: string; isAppAdmin: boolean };
  }
}

const authPlugin: FastifyPluginAsync = async (fastify) => {
  fastify.decorate('authenticate', async (request: FastifyRequest) => {
    const token = request.cookies?.access_token;
    if (!token) throw errors.unauthorized();

    try {
      const payload = jwt.verify(token, config.JWT_SECRET) as JwtPayload;
      request.user = { id: payload.sub, isAppAdmin: payload.isAppAdmin };
    } catch {
      throw errors.unauthorized('Invalid or expired session');
    }
  });
};

export default fp(authPlugin, { name: 'auth', dependencies: ['database'] });
