import { api } from './client';
import type { TransactionCategory } from '@society-app/shared';

export const categoriesApi = {
  list: (societyId: string) =>
    api.get<TransactionCategory[]>(`/societies/${societyId}/categories`),
  create: (societyId: string, data: { name: string; type: 'income' | 'expense' }) =>
    api.post<TransactionCategory>(`/societies/${societyId}/categories`, data),
  update: (societyId: string, catId: string, data: { name: string }) =>
    api.patch<TransactionCategory>(`/societies/${societyId}/categories/${catId}`, data),
  delete: (societyId: string, catId: string) =>
    api.delete<void>(`/societies/${societyId}/categories/${catId}`),
};
