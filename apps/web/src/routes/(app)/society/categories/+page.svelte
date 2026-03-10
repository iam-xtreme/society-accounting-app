<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import { activeSocietyId, isSocietyAdmin } from '$lib/stores/society';
  import { categoriesApi } from '$lib/api/categories';
  import { toast } from '$lib/stores/ui';
  import type { TransactionCategory } from '@society-app/shared';

  let categories: TransactionCategory[] = [];
  let loading = false;
  let error = '';
  let showAddForm = false;
  let addName = '';
  let addType: 'income' | 'expense' = 'expense';
  let adding = false;
  let editingId: string | null = null;
  let editName = '';
  let saving = false;

  async function load() {
    if (!$activeSocietyId) return;
    loading = true;
    error = '';
    try {
      categories = await categoriesApi.list($activeSocietyId);
    } catch (e: unknown) {
      error = e instanceof Error ? e.message : 'Failed to load categories.';
    } finally {
      loading = false;
    }
  }

  async function addCategory() {
    if (!addName || !$activeSocietyId) return;
    adding = true;
    try {
      await categoriesApi.create($activeSocietyId, { name: addName, type: addType });
      toast.success('Category created');
      addName = '';
      addType = 'expense';
      showAddForm = false;
      await load();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to create category');
    } finally {
      adding = false;
    }
  }

  function startEdit(cat: TransactionCategory) {
    editingId = cat.id;
    editName = cat.name;
  }

  async function saveEdit(catId: string) {
    if (!editName || !$activeSocietyId) return;
    saving = true;
    try {
      await categoriesApi.update($activeSocietyId, catId, { name: editName });
      toast.success('Category updated');
      editingId = null;
      await load();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to update category');
    } finally {
      saving = false;
    }
  }

  async function deleteCategory(catId: string, name: string) {
    if (!$activeSocietyId || !confirm(`Delete category "${name}"? This cannot be undone.`)) return;
    try {
      await categoriesApi.delete($activeSocietyId, catId);
      toast.success('Category deleted');
      await load();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to delete category');
    }
  }

  afterNavigate(() => load());

  $: incomeCategories = categories.filter(c => c.type === 'income');
  $: expenseCategories = categories.filter(c => c.type === 'expense');
</script>

<svelte:head><title>Categories — Society Reporting</title></svelte:head>

<div class="p-6 max-w-3xl">
  <div class="flex items-center justify-between mb-5">
    <h1 class="text-2xl font-bold text-gray-900">Transaction Categories</h1>
    {#if $isSocietyAdmin}
      <button
        on:click={() => showAddForm = !showAddForm}
        class="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700"
      >
        {showAddForm ? 'Cancel' : '+ New Category'}
      </button>
    {/if}
  </div>

  {#if error}
    <div class="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
  {/if}

  {#if showAddForm && $isSocietyAdmin}
    <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-5 mb-5">
      <h2 class="text-base font-semibold text-gray-900 mb-4">New Category</h2>
      <form on:submit|preventDefault={addCategory} class="flex flex-wrap gap-3">
        <input
          type="text"
          bind:value={addName}
          required
          placeholder="Category name"
          class="flex-1 min-w-48 border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
        <select bind:value={addType} class="border border-gray-300 rounded-lg px-3 py-2 text-sm">
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
        <button
          type="submit"
          disabled={adding}
          class="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50"
        >
          {adding ? 'Creating…' : 'Create'}
        </button>
      </form>
    </div>
  {/if}

  {#if loading}
    <p class="text-center py-12 text-gray-500 text-sm">Loading…</p>
  {:else}
    {#each [{ label: 'Income', list: incomeCategories, color: 'text-green-700 bg-green-100' }, { label: 'Expense', list: expenseCategories, color: 'text-red-700 bg-red-100' }] as group}
      <div class="mb-6">
        <h2 class="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">{group.label} Categories</h2>
        <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          {#if group.list.length === 0}
            <p class="p-6 text-center text-gray-400 text-sm">No {group.label.toLowerCase()} categories yet.</p>
          {:else}
            <ul class="divide-y divide-gray-100">
              {#each group.list as cat}
                <li class="flex items-center justify-between px-5 py-3">
                  {#if editingId === cat.id}
                    <form on:submit|preventDefault={() => saveEdit(cat.id)} class="flex gap-2 flex-1 mr-3">
                      <input
                        type="text"
                        bind:value={editName}
                        class="flex-1 border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
                      />
                      <button type="submit" disabled={saving} class="text-xs px-3 py-1.5 bg-primary-600 text-white rounded-lg disabled:opacity-50">
                        {saving ? '…' : 'Save'}
                      </button>
                      <button type="button" on:click={() => editingId = null} class="text-xs px-3 py-1.5 border border-gray-300 rounded-lg text-gray-600">
                        Cancel
                      </button>
                    </form>
                  {:else}
                    <div class="flex items-center gap-3">
                      <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium {group.color}">
                        {group.label}
                      </span>
                      <span class="text-sm font-medium text-gray-900">{cat.name}</span>
                    </div>
                    {#if $isSocietyAdmin}
                      <div class="flex gap-2">
                        <button on:click={() => startEdit(cat)} class="text-xs text-gray-500 hover:text-gray-800 px-2 py-1 rounded hover:bg-gray-100">
                          Edit
                        </button>
                        <button on:click={() => deleteCategory(cat.id, cat.name)} class="text-xs text-red-500 hover:text-red-700 px-2 py-1 rounded hover:bg-red-50">
                          Delete
                        </button>
                      </div>
                    {/if}
                  {/if}
                </li>
              {/each}
            </ul>
          {/if}
        </div>
      </div>
    {/each}
  {/if}
</div>
