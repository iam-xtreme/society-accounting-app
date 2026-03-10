import type { FastifyPluginAsync } from 'fastify';
import ms from 'ms';
import { AuthService } from '../services/AuthService';
import { config } from '../config';
import { errors } from '../utils/errors';

const REFRESH_COOKIE = 'refresh_token';
const ACCESS_COOKIE = 'access_token';

const COOKIE_OPTS = {
  httpOnly: true,
  secure: config.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
};

const authRoutes: FastifyPluginAsync = async (fastify) => {
  const authService = new AuthService(fastify.db, config);

  // GET /auth/google — redirect to Google consent
  fastify.get('/google', async (_req, reply) => {
    const url = authService.getAuthUrl();
    return reply.redirect(url);
  });

  // GET /auth/google/callback
  fastify.get<{ Querystring: { code?: string; error?: string } }>(
    '/google/callback',
    async (request, reply) => {
      const { code, error } = request.query;
      if (error || !code) throw errors.unauthorized('Google OAuth denied or failed');

      const { user, tokens } = await authService.handleCallback(code);

      reply
        .setCookie(ACCESS_COOKIE, tokens.accessToken, { ...COOKIE_OPTS, maxAge: Math.floor(ms(config.JWT_EXPIRES_IN as Parameters<typeof ms>[0]) / 1000) })
        .setCookie(REFRESH_COOKIE, tokens.refreshToken, { ...COOKIE_OPTS, maxAge: Math.floor(ms(config.REFRESH_TOKEN_EXPIRES_IN as Parameters<typeof ms>[0]) / 1000) });

      // Redirect to frontend
      const frontendUrl = config.CORS_ORIGIN;
      return reply.redirect(`${frontendUrl}/dashboard`);
    }
  );

  // POST /auth/local/login — dev/test only, password-based login
  fastify.post<{ Body: { email: string; password: string } }>(
    '/local/login',
    { config: { rateLimit: { max: 10, timeWindow: '15 minutes' } } },
    async (request, reply) => {
      const { email, password } = request.body ?? {};
      if (!email || !password) throw errors.validation({ message: 'email and password are required' });

      const { tokens } = await authService.localLogin(email, password);

      return reply
        .setCookie(ACCESS_COOKIE, tokens.accessToken, { ...COOKIE_OPTS, maxAge: Math.floor(ms(config.JWT_EXPIRES_IN as Parameters<typeof ms>[0]) / 1000) })
        .setCookie(REFRESH_COOKIE, tokens.refreshToken, { ...COOKIE_OPTS, maxAge: Math.floor(ms(config.REFRESH_TOKEN_EXPIRES_IN as Parameters<typeof ms>[0]) / 1000) })
        .send({ success: true, data: { expiresIn: tokens.accessTokenExpiresIn } });
    }
  );

  // POST /auth/refresh
  fastify.post('/refresh', async (request, reply) => {
    const refreshToken = request.cookies?.[REFRESH_COOKIE];
    if (!refreshToken) throw errors.unauthorized('No refresh token');

    const tokens = await authService.refreshTokens(refreshToken);

    return reply
      .setCookie(ACCESS_COOKIE, tokens.accessToken, { ...COOKIE_OPTS, maxAge: Math.floor(ms(config.JWT_EXPIRES_IN as Parameters<typeof ms>[0]) / 1000) })
      .setCookie(REFRESH_COOKIE, tokens.refreshToken, { ...COOKIE_OPTS, maxAge: Math.floor(ms(config.REFRESH_TOKEN_EXPIRES_IN as Parameters<typeof ms>[0]) / 1000) })
      .send({ success: true, data: { expiresIn: tokens.accessTokenExpiresIn } });
  });

  // POST /auth/logout
  fastify.post(
    '/logout',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const refreshToken = request.cookies?.[REFRESH_COOKIE];
      if (refreshToken) await authService.logout(refreshToken);

      return reply
        .clearCookie(ACCESS_COOKIE, { path: '/' })
        .clearCookie(REFRESH_COOKIE, { path: '/' })
        .send({ success: true, data: null });
    }
  );

  // GET /auth/me
  fastify.get(
    '/me',
    { preHandler: [fastify.authenticate] },
    async (request, reply) => {
      const data = await authService.getMe(request.user.id);
      return reply.send({ success: true, data });
    }
  );
};

export default authRoutes;
