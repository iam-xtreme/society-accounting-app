<script lang="ts">
  import { page } from '$app/stores';
  import { activeSociety, isSocietyAdmin, userRole } from '$lib/stores/society';
  import { isAppAdmin } from '$lib/stores/auth';

  $: current = $page.url.pathname;

  const navItem = (href: string, label: string) => ({ href, label, active: current.startsWith(href) });
</script>

<aside class="w-64 bg-white border-r border-gray-200 flex flex-col h-full">
  <div class="p-5 border-b border-gray-200">
    <h1 class="text-base font-bold text-gray-900 leading-tight">Society Reporting</h1>
    {#if $activeSociety}
      <p class="text-xs text-gray-500 mt-1 truncate">{$activeSociety.name}</p>
    {/if}
  </div>

  <nav class="flex-1 p-3 space-y-0.5 overflow-y-auto">
    {#each [navItem('/dashboard', 'Dashboard'), navItem('/transactions', 'Transactions'), navItem('/reports', 'Reports')] as item}
      <a href={item.href} class="flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors {item.active ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-100'}">
        {item.label}
      </a>
    {/each}

    {#if $isSocietyAdmin}
      <div class="pt-3 pb-1">
        <p class="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Manage</p>
      </div>
      {#each [navItem('/society/members', 'Members'), navItem('/society/categories', 'Categories'), navItem('/society/settings', 'Settings')] as item}
        <a href={item.href} class="flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors {item.active ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-100'}">
          {item.label}
        </a>
      {/each}
    {/if}

    {#if $isAppAdmin}
      <div class="pt-3 pb-1">
        <p class="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">Admin</p>
      </div>
      <a href="/admin/users" class="flex items-center px-3 py-2 rounded-md text-sm font-medium transition-colors {current.startsWith('/admin') ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-100'}">
        Users
      </a>
    {/if}
  </nav>
</aside>
