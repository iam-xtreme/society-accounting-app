export const API_VERSION = 'v1';
export const API_PREFIX = `/api/${API_VERSION}`;

export const SOCIETY_ROLES = ['society_admin', 'member', 'auditor'] as const;
export const TRANSACTION_TYPES = ['income', 'expense', 'transfer'] as const;
export const REPORT_TYPES = ['income_statement', 'balance_sheet', 'cash_flow'] as const;

export const PAGINATION_DEFAULTS = {
  page: 1,
  limit: 25,
  maxLimit: 100,
} as const;

export const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
  'text/csv',
] as const;

export const MAX_UPLOAD_SIZE_MB = 10;
