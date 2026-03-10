import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import ms from 'ms';
import type { IDbAdapter } from '../adapters/db/IDbAdapter';
import type { User, AuthResponse, JwtPayload } from '@society-app/shared';
import { UserRepository } from '../repositories/UserRepository';
import { SessionRepository } from '../repositories/SessionRepository';
import { errors } from '../utils/errors';
import type { AppConfig } from '../config';
import { AuditService } from './AuditService';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresIn: string;
}

export class AuthService {
  private oauth2Client: OAuth2Client;
  private userRepo: UserRepository;
  private sessionRepo: SessionRepository;
  private audit: AuditService;

  constructor(private db: IDbAdapter, private config: AppConfig) {
    this.oauth2Client = new OAuth2Client(
      config.GOOGLE_CLIENT_ID,
      config.GOOGLE_CLIENT_SECRET,
      config.GOOGLE_REDIRECT_URI
    );
    this.userRepo = new UserRepository(db);
    this.sessionRepo = new SessionRepository(db);
    this.audit = new AuditService(db);
  }

  getAuthUrl(): string {
    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: ['openid', 'email', 'profile'],
      prompt: 'consent',
    });
  }

  async handleCallback(code: string): Promise<{ user: User; tokens: TokenPair }> {
    const { tokens } = await this.oauth2Client.getToken(code);
    this.oauth2Client.setCredentials(tokens);

    const ticket = await this.oauth2Client.verifyIdToken({
      idToken: tokens.id_token!,
      audience: this.config.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload?.sub) throw errors.unauthorized('Invalid Google token');

    const user = await this.userRepo.upsertFromGoogle({
      googleId: payload.sub,
      email: payload.email!,
      name: payload.name ?? payload.email!,
      avatarUrl: payload.picture,
    });

    if (!user.isActive) throw errors.forbidden('Your account has been deactivated');

    const tokenPair = await this.issueTokens(user);
    await this.audit.log({ action: 'CREATE', entityType: 'session', entityId: user.id, userId: user.id, newValues: { method: 'google_oauth' } }).catch(() => {});
    return { user, tokens: tokenPair };
  }

  async issueTokens(user: User): Promise<TokenPair> {
    const payload: Omit<JwtPayload, 'iat' | 'exp'> = {
      sub: user.id,
      isAppAdmin: user.isAppAdmin,
    };

    const accessToken = jwt.sign(payload, this.config.JWT_SECRET, {
      expiresIn: this.config.JWT_EXPIRES_IN as ms.StringValue,
    });

    const refreshToken = randomBytes(40).toString('hex');
    const refreshExpiry = new Date(Date.now() + ms(this.config.REFRESH_TOKEN_EXPIRES_IN as ms.StringValue));
    await this.sessionRepo.create(user.id, refreshToken, refreshExpiry);

    return { accessToken, refreshToken, accessTokenExpiresIn: this.config.JWT_EXPIRES_IN };
  }

  async localLogin(email: string, password: string): Promise<{ user: User; tokens: TokenPair }> {
    if (this.config.NODE_ENV === 'production') {
      throw errors.forbidden('Local login is not available in production');
    }
    const user = await this.userRepo.findByEmailWithPasswordHash(email);
    if (!user || !user.passwordHash) throw errors.unauthorized('Invalid email or password');

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw errors.unauthorized('Invalid email or password');

    if (!user.isActive) throw errors.forbidden('Your account has been deactivated');

    const tokens = await this.issueTokens(user);
    await this.audit.log({ action: 'CREATE', entityType: 'session', entityId: user.id, userId: user.id, newValues: { method: 'local_password' } }).catch(() => {});
    return { user, tokens };
  }

  async refreshTokens(refreshToken: string): Promise<TokenPair> {
    return this.db.transaction(async (trx) => {
      const { createHash } = await import('node:crypto');
      const tokenHash = createHash('sha256').update(refreshToken).digest('hex');
      const session = await trx.queryOne<{ user_id: string; expires_at: string }>(
        `DELETE FROM sessions WHERE token_hash = $1 AND expires_at > NOW() RETURNING user_id, expires_at`,
        [tokenHash]
      );
      if (!session) throw errors.unauthorized('Invalid or expired refresh token');

      const user = await this.userRepo.findById(session.user_id);
      if (!user || !user.isActive) throw errors.unauthorized('User not found or inactive');

      return this.issueTokens(user);
    });
  }

  async logout(refreshToken: string): Promise<void> {
    await this.sessionRepo.deleteByToken(refreshToken);
    await this.audit.log({ action: 'DELETE', entityType: 'session', entityId: 'logout' }).catch(() => {});
  }

  async getMe(userId: string): Promise<AuthResponse> {
    const user = await this.userRepo.findById(userId);
    if (!user) throw errors.unauthorized();

    const societies = await this.db.query<{
      id: string; user_id: string; society_id: string; role: string; created_at: string;
      s_id: string; s_name: string; s_registration_number: string | null;
      s_address: string | null; s_google_account_email: string | null;
      s_google_drive_root_folder_id: string | null; s_is_active: boolean;
      s_created_at: string; s_updated_at: string;
    }>(
      `SELECT usr.*, s.id as s_id, s.name as s_name,
              s.registration_number as s_registration_number,
              s.address as s_address,
              s.google_account_email as s_google_account_email,
              s.google_drive_root_folder_id as s_google_drive_root_folder_id,
              s.is_active as s_is_active,
              s.created_at as s_created_at, s.updated_at as s_updated_at
       FROM user_society_roles usr
       JOIN societies s ON s.id = usr.society_id
       WHERE usr.user_id = $1 AND s.is_active = true
       ORDER BY s.name`,
      [userId]
    );

    return {
      user,
      societies: societies.map((r) => ({
        id: r.id,
        userId: r.user_id,
        societyId: r.society_id,
        role: r.role as any,
        createdAt: r.created_at,
        society: {
          id: r.s_id,
          name: r.s_name,
          registrationNumber: r.s_registration_number,
          address: r.s_address,
          googleAccountEmail: r.s_google_account_email,
          googleDriveRootFolderId: r.s_google_drive_root_folder_id,
          isDriveLinked: !!r.s_google_drive_root_folder_id,
          isActive: r.s_is_active,
          createdAt: r.s_created_at,
          updatedAt: r.s_updated_at,
        },
      })),
    };
  }
}
