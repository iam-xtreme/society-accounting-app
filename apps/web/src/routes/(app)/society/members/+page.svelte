<script lang="ts">
  import { afterNavigate, goto } from '$app/navigation';
  import { activeSocietyId, isSocietyAdmin } from '$lib/stores/society';
  import { membersApi } from '$lib/api/members';
  import { toast } from '$lib/stores/ui';
  import type { SocietyRole } from '@society-app/shared';

  type Member = {
    id: string;
    userId: string;
    societyId: string;
    role: SocietyRole;
    createdAt: string;
    user: { id: string; name: string; email: string; avatarUrl: string | null };
  };

  let members: Member[] = [];
  let loading = false;
  let error = '';
  let showAddForm = false;
  let addEmail = '';
  let addRole: SocietyRole = 'member';
  let adding = false;
  let removingId: string | null = null;
  let updatingId: string | null = null;

  const roles: { value: SocietyRole; label: string }[] = [
    { value: 'society_admin', label: 'Society Admin' },
    { value: 'member', label: 'Member' },
    { value: 'auditor', label: 'Auditor' },
  ];

  async function load() {
    if (!$activeSocietyId) return;
    loading = true;
    error = '';
    try {
      members = await membersApi.list($activeSocietyId) as Member[];
    } catch (e: unknown) {
      error = e instanceof Error ? e.message : 'Failed to load members.';
    } finally {
      loading = false;
    }
  }

  async function addMember() {
    if (!addEmail || !$activeSocietyId) return;
    adding = true;
    try {
      await membersApi.add($activeSocietyId, addEmail, addRole);
      toast.success('Member added successfully');
      addEmail = '';
      addRole = 'member';
      showAddForm = false;
      await load();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to add member');
    } finally {
      adding = false;
    }
  }

  async function changeRole(userId: string, role: SocietyRole) {
    if (!$activeSocietyId) return;
    updatingId = userId;
    try {
      await membersApi.updateRole($activeSocietyId, userId, role);
      toast.success('Role updated');
      await load();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to update role');
    } finally {
      updatingId = null;
    }
  }

  async function removeMember(userId: string) {
    if (!$activeSocietyId || !confirm('Remove this member from the society?')) return;
    removingId = userId;
    try {
      await membersApi.remove($activeSocietyId, userId);
      toast.success('Member removed');
      await load();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to remove member');
    } finally {
      removingId = null;
    }
  }

  afterNavigate(() => load());

  const roleLabel: Record<SocietyRole, string> = {
    society_admin: 'Society Admin',
    member: 'Member',
    auditor: 'Auditor',
  };
  const roleBadge: Record<SocietyRole, string> = {
    society_admin: 'bg-blue-100 text-blue-700',
    member: 'bg-gray-100 text-gray-600',
    auditor: 'bg-yellow-100 text-yellow-700',
  };

  function handleRoleChange(userId: string, e: Event) {
    changeRole(userId, (e.target as HTMLSelectElement).value as SocietyRole);
  }
</script>

<svelte:head><title>Members — Society Reporting</title></svelte:head>

<div class="p-6 max-w-4xl">
  <div class="flex items-center justify-between mb-5">
    <h1 class="text-2xl font-bold text-gray-900">Members</h1>
    {#if $isSocietyAdmin}
      <button
        on:click={() => showAddForm = !showAddForm}
        class="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700"
      >
        {showAddForm ? 'Cancel' : '+ Add Member'}
      </button>
    {/if}
  </div>

  {#if error}
    <div class="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
  {/if}

  {#if showAddForm && $isSocietyAdmin}
    <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-5 mb-5">
      <h2 class="text-base font-semibold text-gray-900 mb-4">Add Member</h2>
      <form on:submit|preventDefault={addMember} class="flex flex-wrap gap-3">
        <input
          type="email"
          bind:value={addEmail}
          required
          placeholder="Email address of registered user"
          class="flex-1 min-w-64 border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
        <select bind:value={addRole} class="border border-gray-300 rounded-lg px-3 py-2 text-sm">
          {#each roles as r}
            <option value={r.value}>{r.label}</option>
          {/each}
        </select>
        <button
          type="submit"
          disabled={adding}
          class="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50"
        >
          {adding ? 'Adding…' : 'Add'}
        </button>
      </form>
    </div>
  {/if}

  <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
    {#if loading}
      <p class="p-8 text-center text-gray-500 text-sm">Loading…</p>
    {:else if members.length === 0}
      <p class="p-8 text-center text-gray-500 text-sm">No members yet.</p>
    {:else}
      <table class="w-full text-sm">
        <thead class="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider">
          <tr>
            <th class="px-5 py-3 text-left">Member</th>
            <th class="px-5 py-3 text-left">Email</th>
            <th class="px-5 py-3 text-left">Role</th>
            <th class="px-5 py-3 text-left">Joined</th>
            {#if $isSocietyAdmin}<th class="px-5 py-3"></th>{/if}
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100">
          {#each members as m}
            <tr class="hover:bg-gray-50">
              <td class="px-5 py-3">
                <div class="flex items-center gap-3">
                  {#if m.user.avatarUrl}
                    <img src={m.user.avatarUrl} alt="" class="w-8 h-8 rounded-full object-cover" />
                  {:else}
                    <div class="w-8 h-8 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-semibold text-xs">
                      {m.user.name.charAt(0).toUpperCase()}
                    </div>
                  {/if}
                  <span class="font-medium text-gray-900">{m.user.name}</span>
                </div>
              </td>
              <td class="px-5 py-3 text-gray-500">{m.user.email}</td>
              <td class="px-5 py-3">
                {#if $isSocietyAdmin}
                  <select
                    value={m.role}
                    disabled={updatingId === m.userId}
                    on:change={(e) => handleRoleChange(m.userId, e)}
                    class="border border-gray-200 rounded px-2 py-1 text-xs bg-white disabled:opacity-50"
                  >
                    {#each roles as r}
                      <option value={r.value}>{r.label}</option>
                    {/each}
                  </select>
                {:else}
                  <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium {roleBadge[m.role]}">
                    {roleLabel[m.role]}
                  </span>
                {/if}
              </td>
              <td class="px-5 py-3 text-gray-500 whitespace-nowrap">
                {new Date(m.createdAt).toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}
              </td>
              {#if $isSocietyAdmin}
                <td class="px-5 py-3 text-right">
                  <button
                    on:click={() => removeMember(m.userId)}
                    disabled={removingId === m.userId}
                    class="text-xs px-3 py-1 rounded border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-40"
                  >
                    {removingId === m.userId ? '…' : 'Remove'}
                  </button>
                </td>
              {/if}
            </tr>
          {/each}
        </tbody>
      </table>
    {/if}
  </div>
</div>
