import { api } from './client';
import type { UserSocietyRole, SocietyRole } from '@society-app/shared';

export const membersApi = {
  list: (societyId: string) =>
    api.get<Array<UserSocietyRole & { user: { id: string; name: string; email: string; avatarUrl: string | null } }>>(`/societies/${societyId}/members`),
  add: (societyId: string, email: string, role: SocietyRole) =>
    api.post<{ message: string }>(`/societies/${societyId}/members`, { email, role }),
  updateRole: (societyId: string, userId: string, role: SocietyRole) =>
    api.patch<{ message: string }>(`/societies/${societyId}/members/${userId}`, { role }),
  remove: (societyId: string, userId: string) =>
    api.delete<void>(`/societies/${societyId}/members/${userId}`),
};
