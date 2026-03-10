import { redirect } from '@sveltejs/kit';
import type { LayoutLoad } from './$types';
import { authApi } from '$lib/api/auth';
import { authStore } from '$lib/stores/auth';
import { societyStore } from '$lib/stores/society';

// Disable SSR for all app pages — auth cookies only exist in the browser.
// The load function runs client-side on every navigation and page refresh.
export const ssr = false;

export const load: LayoutLoad = async () => {
  try {
    const data = await authApi.getMe();
    authStore.setUser(data.user);
    societyStore.setMemberships(data.societies);
    return { user: data.user, societies: data.societies };
  } catch {
    throw redirect(302, '/login');
  }
};
