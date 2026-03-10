import { createHash } from 'crypto';
import type { IDbAdapter } from '../adapters/db/IDbAdapter';

interface SessionRow {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: string;
  created_at: string;
}

export class SessionRepository {
  constructor(private db: IDbAdapter) {}

  private hash(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  async create(userId: string, token: string, expiresAt: Date, trx?: IDbAdapter): Promise<void> {
    const db = trx ?? this.db;
    await db.execute(
      'INSERT INTO sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [userId, this.hash(token), expiresAt.toISOString()]
    );
  }

  async findByToken(token: string): Promise<SessionRow | null> {
    return this.db.queryOne<SessionRow>(
      'SELECT * FROM sessions WHERE token_hash = $1 AND expires_at > NOW()',
      [this.hash(token)]
    );
  }

  async deleteByToken(token: string): Promise<void> {
    await this.db.execute(
      'DELETE FROM sessions WHERE token_hash = $1',
      [this.hash(token)]
    );
  }

  async deleteAllForUser(userId: string): Promise<void> {
    await this.db.execute('DELETE FROM sessions WHERE user_id = $1', [userId]);
  }

  async deleteExpired(): Promise<void> {
    await this.db.execute('DELETE FROM sessions WHERE expires_at <= NOW()');
  }
}
