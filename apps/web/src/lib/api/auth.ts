import { api } from './client';
import type { AuthResponse } from '@society-app/shared';

export const authApi = {
  getMe: () => api.get<AuthResponse>('/auth/me'),
  logout: () => api.post<void>('/auth/logout', {}),
  getGoogleAuthUrl: () => api.get<{ url: string }>('/auth/google'),
  localLogin: (email: string, password: string) =>
    api.post<{ expiresIn: string }>('/auth/local/login', { email, password }),
};
