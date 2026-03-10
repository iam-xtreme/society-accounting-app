import type { IDbAdapter } from '../adapters/db/IDbAdapter';
import type { Document } from '@society-app/shared';

type DocRow = {
  id: string; transaction_id: string; society_id: string; drive_file_id: string;
  drive_web_view_link: string; file_name: string; mime_type: string;
  file_size_bytes: number | null; uploaded_by_user_id: string; created_at: string;
};

function toDocument(row: DocRow): Document {
  return {
    id: row.id, transactionId: row.transaction_id, societyId: row.society_id,
    driveFileId: row.drive_file_id, driveWebViewLink: row.drive_web_view_link,
    fileName: row.file_name, mimeType: row.mime_type, fileSizeBytes: row.file_size_bytes,
    uploadedByUserId: row.uploaded_by_user_id, createdAt: row.created_at,
  };
}

export class DocumentRepository {
  constructor(private db: IDbAdapter) {}

  async create(data: {
    transactionId: string; societyId: string; driveFileId: string; driveWebViewLink: string;
    fileName: string; mimeType: string; fileSizeBytes?: number; uploadedByUserId: string;
  }, trx?: IDbAdapter): Promise<Document> {
    const db = trx ?? this.db;
    const row = await db.queryOne<DocRow>(
      `INSERT INTO documents (transaction_id, society_id, drive_file_id, drive_web_view_link, file_name, mime_type, file_size_bytes, uploaded_by_user_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [data.transactionId, data.societyId, data.driveFileId, data.driveWebViewLink, data.fileName, data.mimeType, data.fileSizeBytes ?? null, data.uploadedByUserId]
    );
    return toDocument(row!);
  }

  async findById(id: string, societyId: string): Promise<Document | null> {
    const row = await this.db.queryOne<DocRow>(
      'SELECT * FROM documents WHERE id = $1 AND society_id = $2', [id, societyId]
    );
    return row ? toDocument(row) : null;
  }

  async findByTransaction(transactionId: string): Promise<Document[]> {
    const rows = await this.db.query<DocRow>(
      'SELECT * FROM documents WHERE transaction_id = $1 ORDER BY created_at', [transactionId]
    );
    return rows.map(toDocument);
  }

  async delete(id: string, societyId: string): Promise<boolean> {
    const count = await this.db.execute(
      'DELETE FROM documents WHERE id = $1 AND society_id = $2', [id, societyId]
    );
    return count > 0;
  }
}
