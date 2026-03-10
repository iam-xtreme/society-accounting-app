<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import { activeSocietyId, isSocietyAdmin } from '$lib/stores/society';
  import { transactionsApi } from '$lib/api/transactions';
  import { categoriesApi } from '$lib/api/categories';
  import { formatCurrency } from '$lib/utils/currency';
  import { formatDate } from '$lib/utils/dates';
  import Badge from '$lib/components/shared/Badge.svelte';
  import TransactionForm from '$lib/components/transactions/TransactionForm.svelte';
  import type { Transaction, TransactionCategory } from '@society-app/shared';

  let transactions: Transaction[] = [];
  let categories: TransactionCategory[] = [];
  let total = 0;
  let loading = false;
  let showForm = false;
  let editTxn: Transaction | null = null;
  let page = 1;
  const limit = 25;

  let filterType = '';
  let filterCategoryId = '';
  let filterDateFrom = '';
  let filterDateTo = '';
  let filterSearch = '';

  async function load() {
    if (!$activeSocietyId) return;
    loading = true;
    try {
      const res = await transactionsApi.list($activeSocietyId, {
        page, limit,
        type: filterType as any || undefined,
        categoryId: filterCategoryId || undefined,
        dateFrom: filterDateFrom || undefined,
        dateTo: filterDateTo || undefined,
        search: filterSearch || undefined,
      });
      transactions = res.data;
      total = res.pagination.total;
    } catch {
      transactions = [];
      total = 0;
    } finally {
      loading = false;
    }
  }

  async function loadCategories() {
    if (!$activeSocietyId) return;
    try {
      categories = await categoriesApi.list($activeSocietyId);
    } catch {
      categories = [];
    }
  }

  afterNavigate(() => { loadCategories(); load(); });
</script>

<svelte:head><title>Transactions — Society Reporting</title></svelte:head>

<TransactionForm bind:open={showForm} {categories} editTransaction={editTxn} onSaved={load} />

<div class="p-6 max-w-6xl">
  <div class="flex items-center justify-between mb-5">
    <h1 class="text-2xl font-bold text-gray-900">Transactions</h1>
    {#if $isSocietyAdmin}
      <button on:click={() => { editTxn = null; showForm = true; }}
        class="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700">
        + New Transaction
      </button>
    {/if}
  </div>

  <!-- Filters -->
  <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-5 grid grid-cols-2 md:grid-cols-4 gap-3">
    <select bind:value={filterType} on:change={() => { page = 1; load(); }} class="border border-gray-300 rounded-lg px-3 py-2 text-sm">
      <option value="">All Types</option>
      <option value="income">Income</option>
      <option value="expense">Expense</option>
      <option value="transfer">Transfer</option>
    </select>
    <select bind:value={filterCategoryId} on:change={() => { page = 1; load(); }} class="border border-gray-300 rounded-lg px-3 py-2 text-sm">
      <option value="">All Categories</option>
      {#each categories as cat}
        <option value={cat.id}>{cat.name}</option>
      {/each}
    </select>
    <input type="date" bind:value={filterDateFrom} on:change={() => { page = 1; load(); }} placeholder="From" class="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
    <input type="date" bind:value={filterDateTo} on:change={() => { page = 1; load(); }} placeholder="To" class="border border-gray-300 rounded-lg px-3 py-2 text-sm" />
    <div class="col-span-2 md:col-span-4">
      <input type="text" bind:value={filterSearch} on:input={() => { page = 1; load(); }} placeholder="Search description…"
        class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
    </div>
  </div>

  <!-- Table -->
  <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
    {#if loading}
      <div class="p-8 space-y-3 animate-pulse">
        {#each [1,2,3,4,5] as _}
          <div class="h-12 bg-gray-200 rounded-lg"></div>
        {/each}
      </div>
    {:else if transactions.length === 0}
      <p class="p-8 text-center text-gray-500 text-sm">No transactions found.</p>
    {:else}
      <table class="w-full text-sm">
        <thead class="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider">
          <tr>
            <th class="px-5 py-3 text-left">Date</th>
            <th class="px-5 py-3 text-left">Description</th>
            <th class="px-5 py-3 text-left">Category</th>
            <th class="px-5 py-3 text-left">Type</th>
            <th class="px-5 py-3 text-right">Amount</th>
            {#if $isSocietyAdmin}<th class="px-5 py-3"></th>{/if}
          </tr>
        </thead>
        <tbody class="divide-y divide-gray-100">
          {#each transactions as txn}
            <tr class="hover:bg-gray-50">
              <td class="px-5 py-3 text-gray-500 whitespace-nowrap">{formatDate(txn.transactionDate)}</td>
              <td class="px-5 py-3 text-gray-900 max-w-xs truncate">
                <a href="/transactions/{txn.id}" class="hover:text-primary-600">{txn.description}</a>
              </td>
              <td class="px-5 py-3 text-gray-500">{txn.category?.name ?? '—'}</td>
              <td class="px-5 py-3"><Badge variant={txn.type}>{txn.type}</Badge></td>
              <td class="px-5 py-3 text-right font-medium {txn.type === 'income' ? 'text-green-600' : 'text-red-600'}">
                {txn.type === 'income' ? '+' : '-'}{formatCurrency(txn.amount)}
              </td>
              {#if $isSocietyAdmin}
                <td class="px-5 py-3">
                  <button on:click={() => { editTxn = txn; showForm = true; }} class="text-gray-400 hover:text-gray-600 text-xs">Edit</button>
                </td>
              {/if}
            </tr>
          {/each}
        </tbody>
      </table>
      {#if total > limit}
        <div class="flex items-center justify-between px-5 py-3 border-t border-gray-100 text-sm text-gray-500">
          <span>{total} total</span>
          <div class="flex gap-2">
            <button disabled={page === 1} on:click={() => { page--; load(); }} class="px-3 py-1 border rounded disabled:opacity-40">Prev</button>
            <button disabled={page * limit >= total} on:click={() => { page++; load(); }} class="px-3 py-1 border rounded disabled:opacity-40">Next</button>
          </div>
        </div>
      {/if}
    {/if}
  </div>
</div>
