import type { IDbAdapter } from '../adapters/db/IDbAdapter';
import type { User } from '@society-app/shared';

interface UserRow {
  id: string;
  google_id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  is_app_admin: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

function toUser(row: UserRow): User {
  return {
    id: row.id,
    googleId: row.google_id,
    email: row.email,
    name: row.name,
    avatarUrl: row.avatar_url,
    isAppAdmin: row.is_app_admin,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class UserRepository {
  constructor(private db: IDbAdapter) {}

  async findById(id: string): Promise<User | null> {
    const row = await this.db.queryOne<UserRow>(
      'SELECT * FROM users WHERE id = $1 AND is_active = true',
      [id]
    );
    return row ? toUser(row) : null;
  }

  async findByGoogleId(googleId: string): Promise<User | null> {
    const row = await this.db.queryOne<UserRow>(
      'SELECT * FROM users WHERE google_id = $1',
      [googleId]
    );
    return row ? toUser(row) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.db.queryOne<UserRow>(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    return row ? toUser(row) : null;
  }

  async findByEmailWithPasswordHash(email: string): Promise<(User & { passwordHash: string | null }) | null> {
    const row = await this.db.queryOne<UserRow & { password_hash: string | null }>(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    if (!row) return null;
    return { ...toUser(row), passwordHash: row.password_hash };
  }

  async upsertFromGoogle(profile: {
    googleId: string;
    email: string;
    name: string;
    avatarUrl?: string;
  }): Promise<User> {
    const row = await this.db.queryOne<UserRow>(
      `INSERT INTO users (google_id, email, name, avatar_url)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (google_id) DO UPDATE
         SET email = EXCLUDED.email,
             name = EXCLUDED.name,
             avatar_url = COALESCE(EXCLUDED.avatar_url, users.avatar_url),
             updated_at = NOW()
       RETURNING *`,
      [profile.googleId, profile.email, profile.name, profile.avatarUrl ?? null]
    );
    return toUser(row!);
  }

  async list(params: { page: number; limit: number; offset: number; search?: string; isActive?: boolean }): Promise<{ users: User[]; total: number }> {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (params.search) {
      conditions.push(`(email ILIKE $${idx} OR name ILIKE $${idx})`);
      values.push(`%${params.search}%`);
      idx++;
    }

    if (params.isActive !== undefined) {
      conditions.push(`is_active = $${idx}`);
      values.push(params.isActive);
      idx++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRow, rows] = await Promise.all([
      this.db.queryOne<{ count: string }>(`SELECT COUNT(*) as count FROM users ${where}`, values),
      this.db.query<UserRow>(
        `SELECT * FROM users ${where} ORDER BY created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
        [...values, params.limit, params.offset]
      ),
    ]);

    return { users: rows.map(toUser), total: parseInt(countRow!.count, 10) };
  }

  async update(id: string, data: Partial<Pick<User, 'name' | 'isActive'>>): Promise<User | null> {
    const sets: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (data.name !== undefined) { sets.push(`name = $${idx++}`); values.push(data.name); }
    if (data.isActive !== undefined) { sets.push(`is_active = $${idx++}`); values.push(data.isActive); }

    if (!sets.length) return this.findById(id);

    values.push(id);
    const row = await this.db.queryOne<UserRow>(
      `UPDATE users SET ${sets.join(', ')}, updated_at = NOW() WHERE id = $${idx} RETURNING *`,
      values
    );
    return row ? toUser(row) : null;
  }
}
