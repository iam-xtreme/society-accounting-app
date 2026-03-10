import { google, type drive_v3 } from 'googleapis';
import { Readable } from 'stream';
import type { IStorageAdapter, UploadOptions, UploadResult, FolderResult } from './IStorageAdapter';
import { decrypt } from '../../utils/crypto';
import { errors } from '../../utils/errors';
import type { IDbAdapter } from '../db/IDbAdapter';
import { config } from '../../config';

export class GoogleDriveAdapter implements IStorageAdapter {
  constructor(private readonly db: IDbAdapter) {}

  private async getDriveClient(societyId: string): Promise<drive_v3.Drive> {
    const row = await this.db.queryOne<{ google_drive_refresh_token_encrypted: string | null }>(
      'SELECT google_drive_refresh_token_encrypted FROM societies WHERE id = $1',
      [societyId]
    );
    if (!row?.google_drive_refresh_token_encrypted) {
      throw errors.driveNotLinked(societyId);
    }
    const refreshToken = decrypt(row.google_drive_refresh_token_encrypted, config.ENCRYPTION_KEY);
    const oauth2 = new google.auth.OAuth2(config.GOOGLE_CLIENT_ID, config.GOOGLE_CLIENT_SECRET);
    oauth2.setCredentials({ refresh_token: refreshToken });
    return google.drive({ version: 'v3', auth: oauth2 });
  }

  async uploadFile(options: UploadOptions): Promise<UploadResult> {
    const drive = await this.getDriveClient(options.societyId);
    try {
      const { data } = await drive.files.create({
        requestBody: {
          name: options.fileName,
          parents: options.parentFolderId ? [options.parentFolderId] : [],
          description: options.description,
        },
        media: { mimeType: options.mimeType, body: Readable.from(options.buffer) },
        fields: 'id,webViewLink,webContentLink',
      });
      return { fileId: data.id!, webViewLink: data.webViewLink!, webContentLink: data.webContentLink ?? undefined };
    } catch (err: any) {
      throw errors.driveUploadFailed(err.message);
    }
  }

  async getFileUrl(fileId: string, societyId?: string): Promise<string> {
    if (!societyId) return `https://drive.google.com/file/d/${fileId}/view`;
    const drive = await this.getDriveClient(societyId);
    const { data } = await drive.files.get({ fileId, fields: 'webViewLink' });
    return data.webViewLink ?? `https://drive.google.com/file/d/${fileId}/view`;
  }

  async deleteFile(fileId: string, societyId?: string): Promise<void> {
    if (!societyId) return;
    const drive = await this.getDriveClient(societyId);
    await drive.files.delete({ fileId }).catch(() => { /* ignore if already deleted */ });
  }

  async createFolder(name: string, parentFolderId?: string, societyId?: string): Promise<FolderResult> {
    if (!societyId) return { folderId: '' };
    const drive = await this.getDriveClient(societyId);

    // Check if folder already exists
    const q = `name = '${name}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false${parentFolderId ? ` and '${parentFolderId}' in parents` : ''}`;
    const { data: existing } = await drive.files.list({ q, fields: 'files(id)', pageSize: 1 });
    if (existing.files?.length) return { folderId: existing.files[0].id! };

    const { data } = await drive.files.create({
      requestBody: {
        name,
        mimeType: 'application/vnd.google-apps.folder',
        parents: parentFolderId ? [parentFolderId] : [],
      },
      fields: 'id',
    });
    return { folderId: data.id! };
  }

  async grantReadAccess(fileId: string, email: string, societyId?: string): Promise<void> {
    if (!societyId) return;
    const drive = await this.getDriveClient(societyId);
    await drive.permissions.create({
      fileId,
      requestBody: { type: 'user', role: 'reader', emailAddress: email },
    }).catch(() => { /* ignore permission errors */ });
  }

  async healthCheck(): Promise<boolean> {
    return true; // Drive connectivity checked per-society when needed
  }

  async ensureSocietyFolders(societyId: string, societyName: string, rootFolderId: string, transactionDate: string): Promise<string> {
    const [year, month] = transactionDate.split('-');
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const monthName = `${month}-${monthNames[parseInt(month, 10) - 1]}`;

    const { folderId: txnRoot } = await this.createFolder('Transactions', rootFolderId, societyId);
    const { folderId: yearFolder } = await this.createFolder(year, txnRoot, societyId);
    const { folderId: monthFolder } = await this.createFolder(monthName, yearFolder, societyId);
    return monthFolder;
  }

  async ensureReportFolder(societyId: string, rootFolderId: string, year: string): Promise<string> {
    const { folderId: reportsRoot } = await this.createFolder('Reports', rootFolderId, societyId);
    const { folderId: yearFolder } = await this.createFolder(year, reportsRoot, societyId);
    return yearFolder;
  }
}
