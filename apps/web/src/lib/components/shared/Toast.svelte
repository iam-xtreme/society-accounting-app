<script lang="ts">
  import { toasts } from '$lib/stores/ui';
  const icons = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' };
  const colors = { success: 'bg-green-600', error: 'bg-red-600', info: 'bg-blue-600', warning: 'bg-yellow-500' };
</script>

<div class="fixed bottom-4 right-4 z-50 space-y-2 pointer-events-none">
  {#each $toasts as t (t.id)}
    <div class="flex items-center gap-3 px-4 py-3 rounded-lg text-white shadow-lg pointer-events-auto text-sm {colors[t.type]}" role="alert">
      <span class="font-bold">{icons[t.type]}</span>
      <span>{t.message}</span>
    </div>
  {/each}
</div>
