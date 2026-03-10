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
