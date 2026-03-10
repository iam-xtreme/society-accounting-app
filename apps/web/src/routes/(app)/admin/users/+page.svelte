<script lang="ts">
  import { afterNavigate, goto } from '$app/navigation';
  import { isAppAdmin } from '$lib/stores/auth';
  import { usersApi } from '$lib/api/users';
  import type { User } from '@society-app/shared';

  let users: User[] = [];
  let total = 0;
  let loading = false;
  let error = '';
  let page = 1;
  const limit = 25;
  let search = '';
  let filterActive: '' | 'true' | 'false' = '';
  let togglingId: string | null = null;

  async function load() {
    loading = true;
    error = '';
    try {
      const res = await usersApi.list({
        page,
        limit,
        search: search || undefined,
        isActive: filterActive === '' ? undefined : filterActive === 'true',
      });
      users = res.data;
      total = res.pagination.total;
    } catch (e: unknown) {
      error = e instanceof Error ? e.message : 'Failed to load users.';
    } finally {
      loading = false;
    }
  }

  async function toggleActive(user: User) {
    togglingId = user.id;
    try {
      await usersApi.update(user.id, { isActive: !user.isActive });
      await load();
    } catch (e: unknown) {
      error = e instanceof Error ? e.message : 'Failed to update user status.';
    } finally {
      togglingId = null;
    }
  }

  // afterNavigate fires after layout loads resolve — stores are guaranteed set
  afterNavigate(() => {
    if (!$isAppAdmin) {
      goto('/dashboard');
      return;
    }
    load();
  });

  function handleSearch() {
    page = 1;
    load();
  }
</script>

<svelte:head><title>User Management — Society Reporting</title></svelte:head>

<div class="p-6 max-w-5xl">
  <div class="flex items-center justify-between mb-5">
    <div>
      <h1 class="text-2xl font-bold text-gray-900">User Management</h1>
      <p class="text-sm text-gray-500 mt-0.5">Manage all registered users across the platform.</p>
    </div>
    <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
      App Admin Only
    </span>
  </div>

  {#if error}
    <div class="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
  {/if}

  <!-- Filters -->
  <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-5 flex flex-wrap gap-3">
    <input
      type="text"
      bind:value={search}
      on:input={handleSearch}
      placeholder="Search by name or email…"
      class="flex-1 min-w-48 border border-gray-300 rounded-lg px-3 py-2 text-sm"
    />
    <select
      bind:value={filterActive}
      on:change={() => { page = 1; load(); }}
      class="border border-gray-300 rounded-lg px-3 py-2 text-sm"
    >
      <option value="">All statuses</option>
      <option value="true">Active</option>
      <option value="false">Inactive</option>
    </select>
  </div>

  <!-- Table -->
  <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
    {#if loading}
      <div class="p-8 space-y-3 animate-pulse">
        {#each [1,2,3,4,5] as _}
          <div class="h-12 bg-gray-200 rounded-lg"></div>
        {/each}
      </div>
    {:else if users.length === 0}
      <p class="p-8 text-center text-gray-500 text-sm">No users found.</p>
    {:else}
      <table class="w-full text-sm">
        <thead class="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider">
          <tr>
            <th class="px-5 py-3 text-left">User</th>
            <th class="px-5 py-3 text-left">Email</th>
            <th class="px-5 py-3 text-left">Role</th>
            <th class="px-5 py-3 text-left">Status</th>
            <th class="px-5 py-3 text-left">Joined</th>
            <th class="px-5 py-3"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100">
          {#each users as user}
            <tr class="hover:bg-gray-50 {!user.isActive ? 'opacity-60' : ''}">
              <td class="px-5 py-3">
                <div class="flex items-center gap-3">
                  {#if user.avatarUrl}
                    <img src={user.avatarUrl} alt="" class="w-8 h-8 rounded-full object-cover" />
                  {:else}
                    <div class="w-8 h-8 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-semibold text-xs">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                  {/if}
                  <span class="font-medium text-gray-900">{user.name}</span>
                </div>
              </td>
              <td class="px-5 py-3 text-gray-500">{user.email}</td>
              <td class="px-5 py-3">
                {#if user.isAppAdmin}
                  <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-700">App Admin</span>
                {:else}
                  <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-600">Member</span>
                {/if}
              </td>
              <td class="px-5 py-3">
                {#if user.isActive}
                  <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700">Active</span>
                {:else}
                  <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-500">Inactive</span>
                {/if}
              </td>
              <td class="px-5 py-3 text-gray-500 whitespace-nowrap">
                {new Date(user.createdAt).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}
              </td>
              <td class="px-5 py-3 text-right">
                <button
                  on:click={() => toggleActive(user)}
                  disabled={togglingId === user.id || user.isAppAdmin}
                  title={user.isAppAdmin ? 'Cannot deactivate an App Admin' : ''}
                  class="text-xs px-3 py-1 rounded border {user.isActive
                    ? 'border-red-300 text-red-600 hover:bg-red-50'
                    : 'border-green-300 text-green-600 hover:bg-green-50'} disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {togglingId === user.id ? '…' : user.isActive ? 'Deactivate' : 'Activate'}
                </button>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>

      {#if total > limit}
        <div class="flex items-center justify-between px-5 py-3 border-t border-gray-100 text-sm text-gray-500">
          <span>{total} total users</span>
          <div class="flex gap-2">
            <button disabled={page === 1} on:click={() => { page--; load(); }} class="px-3 py-1 border rounded disabled:opacity-40">Prev</button>
            <span class="px-3 py-1">Page {page}</span>
            <button disabled={page * limit >= total} on:click={() => { page++; load(); }} class="px-3 py-1 border rounded disabled:opacity-40">Next</button>
          </div>
        </div>
      {/if}
    {/if}
  </div>
</div>
