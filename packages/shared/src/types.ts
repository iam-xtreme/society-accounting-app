// ─── Enums ───────────────────────────────────────────────────────────────────

export type SocietyRole = 'society_admin' | 'member' | 'auditor';
export type TransactionType = 'income' | 'expense' | 'transfer';
export type ReportType = 'income_statement' | 'balance_sheet' | 'cash_flow';
export type AuditAction = 'CREATE' | 'UPDATE' | 'DELETE';

// ─── Domain Models ───────────────────────────────────────────────────────────

export interface User {
  id: string;
  googleId: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  isAppAdmin: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Society {
  id: string;
  name: string;
  registrationNumber: string | null;
  address: string | null;
  googleAccountEmail: string | null;
  googleDriveRootFolderId: string | null;
  isDriveLinked: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserSocietyRole {
  id: string;
  userId: string;
  societyId: string;
  role: SocietyRole;
  createdAt: string;
  user?: User;
  society?: Society;
}

export interface TransactionCategory {
  id: string;
  societyId: string;
  name: string;
  type: 'income' | 'expense';
  isActive: boolean;
  createdAt: string;
}

export interface Transaction {
  id: string;
  societyId: string;
  createdByUserId: string;
  categoryId: string | null;
  type: TransactionType;
  amount: string;
  description: string;
  referenceNumber: string | null;
  transactionDate: string;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  category?: TransactionCategory;
  createdBy?: Pick<User, 'id' | 'name' | 'email'>;
  documents?: Document[];
}

export interface Document {
  id: string;
  transactionId: string;
  societyId: string;
  driveFileId: string;
  driveWebViewLink: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number | null;
  uploadedByUserId: string;
  createdAt: string;
}

export interface Report {
  id: string;
  societyId: string;
  generatedByUserId: string;
  type: ReportType;
  periodStart: string;
  periodEnd: string;
  driveFileId: string;
  driveWebViewLink: string;
  filtersJson: Record<string, unknown>;
  createdAt: string;
  generatedBy?: Pick<User, 'id' | 'name'>;
}

export interface AuditLog {
  id: string;
  societyId: string | null;
  userId: string | null;
  action: AuditAction;
  entityType: string;
  entityId: string;
  oldValuesJson: Record<string, unknown> | null;
  newValuesJson: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
}

// ─── API DTOs ────────────────────────────────────────────────────────────────

export interface CreateTransactionDto {
  type: TransactionType;
  amount: number;
  description: string;
  transactionDate: string;
  categoryId?: string;
  referenceNumber?: string;
}

export interface UpdateTransactionDto {
  type?: TransactionType;
  amount?: number;
  description?: string;
  transactionDate?: string;
  categoryId?: string | null;
  referenceNumber?: string | null;
}

export interface TransactionFilters {
  type?: TransactionType;
  categoryId?: string;
  dateFrom?: string;
  dateTo?: string;
  minAmount?: number;
  maxAmount?: number;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface GenerateReportDto {
  type: ReportType;
  periodStart: string;
  periodEnd: string;
}

export interface DashboardSummary {
  period: { start: string; end: string };
  totalIncome: string;
  totalExpenses: string;
  netBalance: string;
  transactionCount: number;
  incomeByCategory: Array<{ categoryName: string; total: string }>;
  expenseByCategory: Array<{ categoryName: string; total: string }>;
  recentTransactions: Transaction[];
}

// ─── API Response Envelope ────────────────────────────────────────────────────

export interface ApiSuccess<T> {
  success: true;
  data: T;
  pagination?: PaginatedResult<unknown>['pagination'];
}

export interface ApiError {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface JwtPayload {
  sub: string;
  isAppAdmin: boolean;
  iat: number;
  exp: number;
}

export interface AuthResponse {
  user: User;
  societies: Array<UserSocietyRole & { society: Society }>;
}
