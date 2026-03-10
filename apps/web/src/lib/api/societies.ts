import { api } from './client';
import type { Society } from '@society-app/shared';

export const societiesApi = {
  getById: (societyId: string) =>
    api.get<Society>(`/societies/${societyId}`),
  update: (societyId: string, data: Partial<{ name: string; registrationNumber: string; address: string }>) =>
    api.patch<Society>(`/societies/${societyId}`, data),
  getDriveAuthUrl: (societyId: string) =>
    api.get<{ url: string }>(`/societies/${societyId}/drive/auth-url`),
  linkDrive: (societyId: string, code: string) =>
    api.post<{ message: string }>(`/societies/${societyId}/drive/callback`, { code }),
};
