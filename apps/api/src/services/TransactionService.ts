import type { FastifyBaseLogger } from 'fastify';
import type { IDbAdapter } from '../adapters/db/IDbAdapter';
import type { Transaction, TransactionFilters, PaginatedResult, CreateTransactionDto, UpdateTransactionDto } from '@society-app/shared';
import type { IStorageAdapter } from '../adapters/storage/IStorageAdapter';
import { TransactionRepository } from '../repositories/TransactionRepository';
import { AuditService } from './AuditService';
import { errors } from '../utils/errors';

export class TransactionService {
  private repo: TransactionRepository;
  private audit: AuditService;

  constructor(private db: IDbAdapter, private storage: IStorageAdapter, private logger: FastifyBaseLogger) {
    this.repo = new TransactionRepository(db);
    this.audit = new AuditService(db);
  }

  async list(societyId: string, filters: TransactionFilters): Promise<PaginatedResult<Transaction>> {
    return this.repo.list(societyId, filters);
  }

  async getById(id: string, societyId: string): Promise<Transaction> {
    const txn = await this.repo.findById(id, societyId);
    if (!txn) throw errors.notFound('Transaction', id);
    return txn;
  }

  async create(
    dto: CreateTransactionDto,
    societyId: string,
    userId: string,
    file?: { buffer: Buffer; filename: string; mimetype: string },
    ipAddress?: string
  ): Promise<Transaction> {
    return this.db.transaction(async (trx) => {
      const txn = await this.repo.create(
        { societyId, createdByUserId: userId, ...dto },
        trx
      );

      if (file) {
        try {
          const uploadResult = await this.storage.uploadFile({
            societyId,
            fileName: `receipt-${txn.id}-${file.filename}`,
            mimeType: file.mimetype,
            buffer: file.buffer,
          });
          await trx.execute(
            `INSERT INTO documents
               (transaction_id, society_id, drive_file_id, drive_web_view_link, file_name, mime_type, uploaded_by_user_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [txn.id, societyId, uploadResult.fileId, uploadResult.webViewLink,
             file.filename, file.mimetype, userId]
          );
        } catch (err) {
          this.logger.error({ err, txnId: txn.id }, 'Drive upload failed — rolling back transaction');
          throw err;
        }
      }

      await this.audit.log({
        societyId, userId, action: 'CREATE', entityType: 'transaction',
        entityId: txn.id, newValues: dto as Record<string, unknown>, ipAddress,
      }, trx);

      return txn;
    });
  }

  async update(
    id: string,
    societyId: string,
    dto: UpdateTransactionDto,
    userId: string,
    ipAddress?: string
  ): Promise<Transaction> {
    const existing = await this.repo.findById(id, societyId);
    if (!existing) throw errors.notFound('Transaction', id);

    const updated = await this.db.transaction(async (trx) => {
      const result = await this.repo.update(id, societyId, dto as Record<string, unknown>, trx);
      await this.audit.log({
        societyId, userId, action: 'UPDATE', entityType: 'transaction',
        entityId: id, oldValues: existing as Record<string, unknown>, newValues: dto as Record<string, unknown>, ipAddress,
      }, trx);
      return result!;
    });

    return updated;
  }

  async delete(id: string, societyId: string, userId: string, ipAddress?: string): Promise<void> {
    const existing = await this.repo.findById(id, societyId);
    if (!existing) throw errors.notFound('Transaction', id);

    await this.db.transaction(async (trx) => {
      await this.repo.softDelete(id, societyId, trx);
      await this.audit.log({
        societyId, userId, action: 'DELETE', entityType: 'transaction',
        entityId: id, oldValues: existing as Record<string, unknown>, ipAddress,
      }, trx);
    });
  }
}
