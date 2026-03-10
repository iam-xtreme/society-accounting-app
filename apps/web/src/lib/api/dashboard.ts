import { api } from './client';
import type { DashboardSummary } from '@society-app/shared';

type Period = 'current_month' | 'last_month' | 'current_quarter' | 'current_year' | 'custom';

export const dashboardApi = {
  get: (societyId: string, period: Period = 'current_month', dateFrom?: string, dateTo?: string) => {
    const params = new URLSearchParams({ period });
    if (period === 'custom' && dateFrom && dateTo) {
      params.set('dateFrom', dateFrom);
      params.set('dateTo', dateTo);
    }
    return api.get<DashboardSummary>(`/societies/${societyId}/dashboard?${params}`);
  },
};
