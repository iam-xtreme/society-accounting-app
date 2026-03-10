import { writable, derived } from 'svelte/store';
import type { User } from '@society-app/shared';

interface AuthState {
  user: User | null;
  loading: boolean;
  initialized: boolean;
}

const _auth = writable<AuthState>({ user: null, loading: false, initialized: false });

export const authStore = {
  subscribe: _auth.subscribe,
  setUser: (user: User | null) =>
    _auth.update((s) => ({ ...s, user, initialized: true })),
  setLoading: (loading: boolean) => _auth.update((s) => ({ ...s, loading })),
  clear: () => _auth.update((s) => ({ ...s, user: null })),
};

export const currentUser = derived(_auth, ($auth) => $auth.user);
export const isAuthenticated = derived(_auth, ($auth) => !!$auth.user);
export const isAppAdmin = derived(_auth, ($auth) => $auth.user?.isAppAdmin ?? false);
