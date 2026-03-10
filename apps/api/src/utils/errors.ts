export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const errors = {
  notFound: (entity: string, id?: string) =>
    new AppError(404, 'NOT_FOUND', id ? `${entity} '${id}' not found` : `${entity} not found`),

  unauthorized: (message = 'Authentication required') =>
    new AppError(401, 'UNAUTHORIZED', message),

  forbidden: (message = 'Insufficient permissions for this action') =>
    new AppError(403, 'FORBIDDEN', message),

  validation: (details: Record<string, unknown>) =>
    new AppError(422, 'VALIDATION_ERROR', 'Request validation failed', details),

  conflict: (message: string) =>
    new AppError(409, 'CONFLICT', message),

  driveNotLinked: (societyId: string) =>
    new AppError(400, 'DRIVE_NOT_LINKED', `Society '${societyId}' has no linked Google Drive`),

  driveUploadFailed: (reason?: string) =>
    new AppError(502, 'DRIVE_UPLOAD_FAILED', `Google Drive upload failed${reason ? `: ${reason}` : ''}`),

  internal: (message = 'An unexpected error occurred') =>
    new AppError(500, 'INTERNAL_ERROR', message),

  invalidFileType: (allowed: string[]) =>
    new AppError(422, 'INVALID_FILE_TYPE', `Invalid file type. Allowed: ${allowed.join(', ')}`),

  fileTooLarge: (maxMb: number) =>
    new AppError(413, 'FILE_TOO_LARGE', `File exceeds maximum size of ${maxMb}MB`),

  driveQuotaExceeded: () =>
    new AppError(507, 'DRIVE_QUOTA_EXCEEDED', 'Google Drive storage quota exceeded'),

  driveAuthFailed: () =>
    new AppError(502, 'DRIVE_AUTH_FAILED', 'Google Drive authentication failed — re-link the society Drive account'),
};
