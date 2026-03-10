import type { SocietyRole } from '@society-app/shared';

export function canEditTransactions(role: SocietyRole | null): boolean {
  return role === 'society_admin';
}

export function canViewDocuments(role: SocietyRole | null): boolean {
  return role === 'society_admin' || role === 'auditor';
}

export function canGenerateReports(role: SocietyRole | null): boolean {
  return role === 'society_admin';
}

export function canViewReports(role: SocietyRole | null): boolean {
  return role === 'society_admin' || role === 'auditor';
}

export function canManageMembers(role: SocietyRole | null): boolean {
  return role === 'society_admin';
}
