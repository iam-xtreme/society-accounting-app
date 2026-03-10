<script lang="ts">
  import { societyStore, activeSociety } from '$lib/stores/society';
  import { currentUser, authStore } from '$lib/stores/auth';
  import { authApi } from '$lib/api/auth';
  import { goto } from '$app/navigation';

  async function logout() {
    try {
      await authApi.logout();
    } catch {
      // Server logout failed (session may already be expired) — clear client state anyway
    }
    authStore.clear();
    societyStore.clear();
    await goto('/login');
  }

  function handleSocietyChange(e: Event) {
    societyStore.switchSociety((e.target as HTMLSelectElement).value);
  }
</script>

<header class="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6 flex-shrink-0">
  <!-- Society switcher -->
  <div class="flex items-center gap-2">
    <span class="text-sm text-gray-500">Society:</span>
    <select
      class="text-sm font-medium text-gray-900 bg-transparent border-none outline-none cursor-pointer"
      value={$activeSociety?.id ?? ''}
      on:change={handleSocietyChange}
    >
      {#each $societyStore?.memberships ?? [] as m}
        <option value={m.societyId}>{m.society.name}</option>
      {/each}
    </select>
  </div>

  <!-- User menu -->
  <div class="flex items-center gap-3">
    {#if $currentUser?.avatarUrl}
      <img src={$currentUser.avatarUrl} alt={$currentUser.name} class="w-7 h-7 rounded-full" />
    {/if}
    <span class="text-sm text-gray-700">{$currentUser?.name}</span>
    <button on:click={logout} class="text-sm text-gray-500 hover:text-gray-700">Sign out</button>
  </div>
</header>
