import type { IDbAdapter } from '../adapters/db/IDbAdapter';
import type { GoogleDriveAdapter } from '../adapters/storage/GoogleDriveAdapter';
import { DocumentRepository } from '../repositories/DocumentRepository';
import { SocietyRepository } from '../repositories/SocietyRepository';
import { AuditService } from './AuditService';
import { errors } from '../utils/errors';
import type { Document } from '@society-app/shared';

export class DocumentService {
  private docRepo: DocumentRepository;
  private societyRepo: SocietyRepository;
  private audit: AuditService;

  constructor(private db: IDbAdapter, private storage: GoogleDriveAdapter) {
    this.docRepo = new DocumentRepository(db);
    this.societyRepo = new SocietyRepository(db);
    this.audit = new AuditService(db);
  }

  async upload(opts: {
    transactionId: string;
    societyId: string;
    transactionDate: string;
    fileName: string;
    mimeType: string;
    buffer: Buffer;
    uploadedByUserId: string;
    ipAddress?: string;
  }): Promise<Document> {
    const society = await this.societyRepo.findById(opts.societyId);
    if (!society?.googleDriveRootFolderId) throw errors.driveNotLinked(opts.societyId);

    const monthFolder = await this.storage.ensureSocietyFolders(
      opts.societyId, society.name, society.googleDriveRootFolderId, opts.transactionDate
    );

    const safeFileName = `receipt-${opts.transactionId}-${opts.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    const uploadResult = await this.storage.uploadFile({
      societyId: opts.societyId,
      fileName: safeFileName,
      mimeType: opts.mimeType,
      buffer: opts.buffer,
      parentFolderId: monthFolder,
    });

    const doc = await this.docRepo.create({
      transactionId: opts.transactionId,
      societyId: opts.societyId,
      driveFileId: uploadResult.fileId,
      driveWebViewLink: uploadResult.webViewLink,
      fileName: opts.fileName,
      mimeType: opts.mimeType,
      fileSizeBytes: opts.buffer.length,
      uploadedByUserId: opts.uploadedByUserId,
    });

    await this.audit.log({ societyId: opts.societyId, userId: opts.uploadedByUserId, action: 'CREATE', entityType: 'document', entityId: doc.id, ipAddress: opts.ipAddress });
    return doc;
  }

  async getById(id: string, societyId: string): Promise<Document> {
    const doc = await this.docRepo.findById(id, societyId);
    if (!doc) throw errors.notFound('Document', id);
    return doc;
  }

  async delete(id: string, societyId: string, userId: string): Promise<void> {
    const doc = await this.docRepo.findById(id, societyId);
    if (!doc) throw errors.notFound('Document', id);
    await this.storage.deleteFile(doc.driveFileId, societyId);
    await this.docRepo.delete(id, societyId);
    await this.audit.log({ societyId, userId, action: 'DELETE', entityType: 'document', entityId: id, oldValues: { driveFileId: doc.driveFileId } });
  }
}
