import type { IDbAdapter } from '../adapters/db/IDbAdapter';
import type { AuditAction } from '@society-app/shared';
import { AuditLogRepository } from '../repositories/AuditLogRepository';

export class AuditService {
  private repo: AuditLogRepository;

  constructor(db: IDbAdapter) {
    this.repo = new AuditLogRepository(db);
  }

  async log(data: {
    societyId?: string;
    userId?: string;
    action: AuditAction;
    entityType: string;
    entityId: string;
    oldValues?: Record<string, unknown>;
    newValues?: Record<string, unknown>;
    ipAddress?: string;
  }, trx?: IDbAdapter): Promise<void> {
    await this.repo.create({
      societyId: data.societyId,
      userId: data.userId,
      action: data.action,
      entityType: data.entityType,
      entityId: data.entityId,
      oldValuesJson: data.oldValues,
      newValuesJson: data.newValues,
      ipAddress: data.ipAddress,
    }, trx);
  }
}
