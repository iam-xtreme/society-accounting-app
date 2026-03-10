import type { SocietyRole } from '@society-app/shared';

/** All three society-level roles */
export const ALL_SOCIETY_ROLES: SocietyRole[] = ['society_admin', 'member', 'auditor'];

/** Society admin only */
export const ADMIN_ONLY: SocietyRole[] = ['society_admin'];

/** Society admin + auditor */
export const ADMIN_AND_AUDITOR: SocietyRole[] = ['society_admin', 'auditor'];
