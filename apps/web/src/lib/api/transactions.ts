import { api } from './client';
import type { Transaction, CreateTransactionDto, TransactionFilters, PaginatedResult } from '@society-app/shared';

export const transactionsApi = {
  list: (societyId: string, filters: TransactionFilters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v !== undefined && params.set(k, String(v)));
    const qs = params.toString();
    return api.get<PaginatedResult<Transaction>>(`/societies/${societyId}/transactions${qs ? '?' + qs : ''}`);
  },
  getById: (societyId: string, txId: string) =>
    api.get<Transaction>(`/societies/${societyId}/transactions/${txId}`),
  create: (societyId: string, dto: CreateTransactionDto) =>
    api.post<Transaction>(`/societies/${societyId}/transactions`, dto),
  update: (societyId: string, txId: string, dto: Partial<CreateTransactionDto>) =>
    api.patch<Transaction>(`/societies/${societyId}/transactions/${txId}`, dto),
  delete: (societyId: string, txId: string) =>
    api.delete<void>(`/societies/${societyId}/transactions/${txId}`),
};
