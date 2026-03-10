import { api } from './client';
import type { Report, GenerateReportDto } from '@society-app/shared';

export const reportsApi = {
  list: (societyId: string) =>
    api.get<Report[]>(`/societies/${societyId}/reports`),
  getById: (societyId: string, reportId: string) =>
    api.get<Report>(`/societies/${societyId}/reports/${reportId}`),
  generate: (societyId: string, dto: GenerateReportDto) =>
    api.post<Report>(`/societies/${societyId}/reports/generate`, dto),
};
