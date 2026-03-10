import type { IDbAdapter } from '../adapters/db/IDbAdapter';
import type { AuditAction } from '@society-app/shared';

export interface CreateAuditLogDto {
  societyId?: string;
  userId?: string;
  action: AuditAction;
  entityType: string;
  entityId: string;
  oldValuesJson?: Record<string, unknown>;
  newValuesJson?: Record<string, unknown>;
  ipAddress?: string;
}

export class AuditLogRepository {
  constructor(private db: IDbAdapter) {}

  async list(
    opts: { societyId?: string; userId?: string; entityType?: string; page?: number; limit?: number }
  ): Promise<{ data: Array<Record<string, unknown>>; total: number }> {
    const page = Math.max(1, opts.page ?? 1);
    const limit = Math.min(100, Math.max(1, opts.limit ?? 25));
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const values: unknown[] = [];
    let i = 1;
    if (opts.societyId) { conditions.push(`society_id = $${i++}`); values.push(opts.societyId); }
    if (opts.userId) { conditions.push(`user_id = $${i++}`); values.push(opts.userId); }
    if (opts.entityType) { conditions.push(`entity_type = $${i++}`); values.push(opts.entityType); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [countRow, rows] = await Promise.all([
      this.db.queryOne<{ count: string }>(`SELECT COUNT(*) as count FROM audit_logs ${where}`, values),
      this.db.query<Record<string, unknown>>(
        `SELECT * FROM audit_logs ${where} ORDER BY created_at DESC LIMIT $${i} OFFSET $${i + 1}`,
        [...values, limit, offset]
      ),
    ]);

    return { data: rows, total: parseInt(countRow!.count, 10) };
  }

  async create(data: CreateAuditLogDto, trx?: IDbAdapter): Promise<void> {
    const db = trx ?? this.db;
    await db.execute(
      `INSERT INTO audit_logs
         (society_id, user_id, action, entity_type, entity_id, old_values_json, new_values_json, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        data.societyId ?? null, data.userId ?? null, data.action,
        data.entityType, data.entityId,
        data.oldValuesJson ? JSON.stringify(data.oldValuesJson) : null,
        data.newValuesJson ? JSON.stringify(data.newValuesJson) : null,
        data.ipAddress ?? null,
      ]
    );
  }
}
