<script lang="ts">
  import { onMount } from 'svelte';
  import { activeSocietyId, activeSociety } from '$lib/stores/society';
  import { dashboardApi } from '$lib/api/dashboard';
  import { formatCurrency } from '$lib/utils/currency';
  import { formatDate } from '$lib/utils/dates';
  import type { DashboardSummary } from '@society-app/shared';

  type Period = 'current_month' | 'last_month' | 'current_quarter' | 'current_year';

  let summary: DashboardSummary | null = null;
  let loading = false;
  let error = '';
  let period: Period = 'current_month';

  const periods: { value: Period; label: string }[] = [
    { value: 'current_month', label: 'This Month' },
    { value: 'last_month', label: 'Last Month' },
    { value: 'current_quarter', label: 'This Quarter' },
    { value: 'current_year', label: 'This Year' },
  ];

  async function loadDashboard() {
    if (!$activeSocietyId) return;
    loading = true; error = '';
    try {
      summary = await dashboardApi.get($activeSocietyId, period);
    } catch (e: unknown) {
      error = e instanceof Error ? e.message : 'Failed to load dashboard';
    } finally {
      loading = false;
    }
  }

  $: $activeSocietyId, period, loadDashboard();
</script>

<svelte:head><title>Dashboard — Society Reporting</title></svelte:head>

<div class="p-6 max-w-6xl">
  <div class="flex items-center justify-between mb-6">
    <h1 class="text-2xl font-bold text-gray-900">{$activeSociety?.name ?? 'Dashboard'}</h1>
    <div class="flex gap-2">
      {#each periods as p}
        <button
          on:click={() => period = p.value}
          class="px-3 py-1.5 text-sm rounded-lg font-medium transition-colors {period === p.value ? 'bg-primary-600 text-white' : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'}"
        >{p.label}</button>
      {/each}
    </div>
  </div>

  {#if loading}
    <div class="space-y-4 animate-pulse">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="h-24 bg-gray-200 rounded-xl"></div>
        <div class="h-24 bg-gray-200 rounded-xl"></div>
        <div class="h-24 bg-gray-200 rounded-xl"></div>
      </div>
      <div class="h-64 bg-gray-200 rounded-xl"></div>
    </div>
  {:else if error}
    <div class="bg-red-50 text-red-700 rounded-lg p-4 text-sm">{error}</div>
  {:else if summary}
    <!-- Summary cards -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
      <div class="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <p class="text-sm text-gray-500 font-medium">Total Income</p>
        <p class="text-2xl font-bold text-green-600 mt-1">{formatCurrency(summary.totalIncome)}</p>
        <p class="text-xs text-gray-400 mt-1">{summary.period.start} – {summary.period.end}</p>
      </div>
      <div class="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <p class="text-sm text-gray-500 font-medium">Total Expenses</p>
        <p class="text-2xl font-bold text-red-600 mt-1">{formatCurrency(summary.totalExpenses)}</p>
        <p class="text-xs text-gray-400 mt-1">{summary.period.start} – {summary.period.end}</p>
      </div>
      <div class="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <p class="text-sm text-gray-500 font-medium">Net Balance</p>
        <p class="text-2xl font-bold mt-1 {parseFloat(summary.netBalance) >= 0 ? 'text-blue-600' : 'text-red-600'}">{formatCurrency(summary.netBalance)}</p>
      </div>
    </div>

    <!-- Recent transactions -->
    <div class="bg-white rounded-xl shadow-sm border border-gray-200">
      <div class="p-5 border-b border-gray-200">
        <h2 class="text-base font-semibold text-gray-900">Recent Transactions</h2>
      </div>
      {#if summary.recentTransactions.length === 0}
        <p class="p-8 text-center text-gray-500 text-sm">No transactions for this period.</p>
      {:else}
        <div class="divide-y divide-gray-100">
          {#each summary.recentTransactions as txn}
            <div class="flex items-center justify-between px-5 py-3">
              <div>
                <p class="text-sm font-medium text-gray-900">{txn.description}</p>
                <p class="text-xs text-gray-500">{formatDate(txn.transactionDate)}{txn.category ? ` · ${txn.category.name}` : ''}</p>
              </div>
              <span class="text-sm font-semibold {txn.type === 'income' ? 'text-green-600' : 'text-red-600'}">
                {txn.type === 'income' ? '+' : '-'}{formatCurrency(txn.amount)}
              </span>
            </div>
          {/each}
        </div>
        <div class="p-4 border-t border-gray-100">
          <a href="/transactions" class="text-sm text-primary-600 hover:underline">View all transactions →</a>
        </div>
      {/if}
    </div>
  {/if}
</div>
