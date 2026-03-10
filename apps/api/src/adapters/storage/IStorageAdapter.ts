export interface UploadOptions {
  societyId: string;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
  parentFolderId?: string;
  description?: string;
}

export interface UploadResult {
  fileId: string;
  webViewLink: string;
  webContentLink?: string;
}

export interface FolderResult {
  folderId: string;
  webViewLink?: string;
}

export interface IStorageAdapter {
  uploadFile(options: UploadOptions): Promise<UploadResult>;
  getFileUrl(fileId: string, societyId?: string): Promise<string>;
  deleteFile(fileId: string, societyId?: string): Promise<void>;
  createFolder(name: string, parentFolderId?: string, societyId?: string): Promise<FolderResult>;
  grantReadAccess(fileId: string, email: string, societyId?: string): Promise<void>;
  healthCheck(): Promise<boolean>;
}
