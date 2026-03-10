import { api } from './client';
import type { User, PaginatedResult } from '@society-app/shared';

export const usersApi = {
  list: (params?: { page?: number; limit?: number; search?: string; isActive?: boolean }) => {
    const qs = params ? '?' + new URLSearchParams(Object.entries(params).filter(([,v]) => v !== undefined).map(([k,v]) => [k, String(v)])).toString() : '';
    return api.get<PaginatedResult<User>>(`/users${qs}`);
  },
  getById: (userId: string) => api.get<User>(`/users/${userId}`),
  update: (userId: string, data: { name?: string; isActive?: boolean }) =>
    api.patch<User>(`/users/${userId}`, data),
  deactivate: (userId: string) => api.delete<void>(`/users/${userId}`),
};
