import type { IDbAdapter } from '../adapters/db/IDbAdapter';
import type { Society, UserSocietyRole, SocietyRole } from '@society-app/shared';

type SocietyRow = {
  id: string; name: string; registration_number: string | null; address: string | null;
  google_account_email: string | null; google_drive_root_folder_id: string | null;
  google_drive_refresh_token_encrypted: string | null; is_active: boolean;
  created_at: string; updated_at: string;
};

function toSociety(row: SocietyRow): Society {
  return {
    id: row.id, name: row.name, registrationNumber: row.registration_number,
    address: row.address, googleAccountEmail: row.google_account_email,
    googleDriveRootFolderId: row.google_drive_root_folder_id,
    isDriveLinked: !!row.google_drive_root_folder_id,
    isActive: row.is_active, createdAt: row.created_at, updatedAt: row.updated_at,
  };
}

interface MemberRow {
  id: string;
  user_id: string;
  society_id: string;
  role: string;
  created_at: string;
  u_name: string;
  u_email: string;
  u_avatar: string | null;
}

export class SocietyRepository {
  constructor(private db: IDbAdapter) {}

  async create(data: { name: string; registrationNumber?: string; address?: string }): Promise<Society> {
    const row = await this.db.queryOne<SocietyRow>(
      `INSERT INTO societies (name, registration_number, address) VALUES ($1, $2, $3) RETURNING *`,
      [data.name, data.registrationNumber ?? null, data.address ?? null]
    );
    return toSociety(row!);
  }

  async findById(id: string): Promise<Society | null> {
    const row = await this.db.queryOne<SocietyRow>('SELECT * FROM societies WHERE id = $1', [id]);
    return row ? toSociety(row) : null;
  }

  async findByIdWithToken(id: string): Promise<(Society & { encryptedToken: string | null }) | null> {
    const row = await this.db.queryOne<SocietyRow>('SELECT * FROM societies WHERE id = $1', [id]);
    if (!row) return null;
    return { ...toSociety(row), encryptedToken: row.google_drive_refresh_token_encrypted };
  }

  async update(id: string, data: Partial<{ name: string; registrationNumber: string; address: string }>): Promise<Society | null> {
    const sets: string[] = []; const params: unknown[] = []; let idx = 1;
    if (data.name) { sets.push(`name = $${idx++}`); params.push(data.name); }
    if (data.registrationNumber !== undefined) { sets.push(`registration_number = $${idx++}`); params.push(data.registrationNumber); }
    if (data.address !== undefined) { sets.push(`address = $${idx++}`); params.push(data.address); }
    if (!sets.length) return this.findById(id);
    params.push(id);
    const row = await this.db.queryOne<SocietyRow>(
      `UPDATE societies SET ${sets.join(', ')}, updated_at = NOW() WHERE id = $${idx} RETURNING *`, params
    );
    return row ? toSociety(row) : null;
  }

  async linkDrive(id: string, googleAccountEmail: string, encryptedToken: string, rootFolderId: string): Promise<void> {
    await this.db.execute(
      `UPDATE societies SET google_account_email = $1, google_drive_refresh_token_encrypted = $2, google_drive_root_folder_id = $3, updated_at = NOW() WHERE id = $4`,
      [googleAccountEmail, encryptedToken, rootFolderId, id]
    );
  }

  async getMembers(
    societyId: string,
    opts: { page?: number; limit?: number } = {}
  ): Promise<{ data: Array<Omit<UserSocietyRole, 'user' | 'society'> & { user: { id: string; name: string; email: string; avatarUrl: string | null } }>; total: number }> {
    const page = Math.max(1, opts.page ?? 1);
    const limit = Math.min(100, Math.max(1, opts.limit ?? 50));
    const offset = (page - 1) * limit;

    const [countRow, rows] = await Promise.all([
      this.db.queryOne<{ count: string }>(
        `SELECT COUNT(*) as count FROM user_society_roles WHERE society_id = $1`, [societyId]
      ),
      this.db.query<MemberRow>(
        `SELECT usr.id, usr.user_id, usr.society_id, usr.role, usr.created_at,
                u.name as u_name, u.email as u_email, u.avatar_url as u_avatar
         FROM user_society_roles usr JOIN users u ON u.id = usr.user_id
         WHERE usr.society_id = $1 ORDER BY usr.role, u.name
         LIMIT $2 OFFSET $3`,
        [societyId, limit, offset]
      ),
    ]);

    return {
      data: rows.map((r) => ({
        id: r.id, userId: r.user_id, societyId: r.society_id,
        role: r.role as SocietyRole, createdAt: r.created_at,
        user: { id: r.user_id, name: r.u_name, email: r.u_email, avatarUrl: r.u_avatar },
      })),
      total: parseInt(countRow!.count, 10),
    };
  }

  async addMember(societyId: string, userId: string, role: SocietyRole): Promise<void> {
    await this.db.execute(
      `INSERT INTO user_society_roles (user_id, society_id, role) VALUES ($1, $2, $3)
       ON CONFLICT (user_id, society_id) DO UPDATE SET role = EXCLUDED.role`,
      [userId, societyId, role]
    );
  }

  async updateMemberRole(societyId: string, userId: string, role: SocietyRole): Promise<void> {
    await this.db.execute(
      `UPDATE user_society_roles SET role = $1 WHERE user_id = $2 AND society_id = $3`,
      [role, userId, societyId]
    );
  }

  async removeMember(societyId: string, userId: string): Promise<void> {
    await this.db.execute(
      `DELETE FROM user_society_roles WHERE user_id = $1 AND society_id = $2`,
      [userId, societyId]
    );
  }
}
