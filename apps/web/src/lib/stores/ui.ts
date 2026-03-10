import { writable } from 'svelte/store';

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
  duration?: number;
}

const _toasts = writable<Toast[]>([]);

export const toasts = { subscribe: _toasts.subscribe };

export function addToast(toast: Omit<Toast, 'id'>) {
  const id = Math.random().toString(36).slice(2);
  _toasts.update((t) => [...t, { ...toast, id }]);
  setTimeout(() => {
    _toasts.update((t) => t.filter((x) => x.id !== id));
  }, toast.duration ?? 4000);
}

export const toast = {
  success: (message: string) => addToast({ type: 'success', message }),
  error: (message: string) => addToast({ type: 'error', message }),
  info: (message: string) => addToast({ type: 'info', message }),
  warning: (message: string) => addToast({ type: 'warning', message }),
};
