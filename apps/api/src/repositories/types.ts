// Shared DTO types used across repositories
export interface CreateTransactionDto {
  type: 'income' | 'expense' | 'transfer';
  amount: number;
  description: string;
  transactionDate: string;
  categoryId?: string;
  referenceNumber?: string;
}

export interface UpdateTransactionDto {
  type?: 'income' | 'expense' | 'transfer';
  amount?: number;
  description?: string;
  transactionDate?: string;
  categoryId?: string | null;
  referenceNumber?: string | null;
}
