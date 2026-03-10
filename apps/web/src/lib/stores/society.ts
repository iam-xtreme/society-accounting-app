import { writable, derived } from 'svelte/store';
import type { Society, SocietyRole, UserSocietyRole } from '@society-app/shared';

interface SocietyState {
  activeSociety: Society | null;
  userRole: SocietyRole | null;
  memberships: Array<UserSocietyRole & { society: Society }>;
}

const _society = writable<SocietyState>({
  activeSociety: null,
  userRole: null,
  memberships: [],
});

export const societyStore = {
  subscribe: _society.subscribe,
  setMemberships: (memberships: Array<UserSocietyRole & { society: Society }>) => {
    _society.update((s) => ({
      ...s,
      memberships,
      activeSociety: memberships[0]?.society ?? null,
      userRole: memberships[0]?.role ?? null,
    }));
  },
  switchSociety: (societyId: string) => {
    _society.update((s) => {
      const membership = s.memberships.find((m) => m.societyId === societyId);
      return {
        ...s,
        activeSociety: membership?.society ?? s.activeSociety,
        userRole: membership?.role ?? s.userRole,
      };
    });
  },
  clear: () => _society.set({ activeSociety: null, userRole: null, memberships: [] }),
};

export const activeSociety = derived(_society, ($s) => $s.activeSociety);
export const activeSocietyId = derived(_society, ($s) => $s.activeSociety?.id ?? null);
export const userRole = derived(_society, ($s) => $s.userRole);
export const isSocietyAdmin = derived(_society, ($s) => $s.userRole === 'society_admin');
export const isAuditor = derived(_society, ($s) => $s.userRole === 'auditor');
export const isMember = derived(_society, ($s) => $s.userRole === 'member');
