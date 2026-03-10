<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import { activeSocietyId, isSocietyAdmin } from '$lib/stores/society';
  import { reportsApi } from '$lib/api/reports';
  import GenerateReportModal from '$lib/components/reports/GenerateReportModal.svelte';
  import type { Report } from '@society-app/shared';
  import { formatDate } from '$lib/utils/dates';

  let reports: Report[] = [];
  let loading = false;
  let showGenerate = false;

  async function load() {
    if (!$activeSocietyId) return;
    loading = true;
    try { reports = await reportsApi.list($activeSocietyId); }
    catch { reports = []; }
    finally { loading = false; }
  }

  const typeLabel: Record<string, string> = {
    income_statement: 'Income Statement',
    balance_sheet: 'Balance Sheet',
    cash_flow: 'Cash Flow Statement',
  };

  afterNavigate(() => load());
</script>

<svelte:head><title>Reports — Society Reporting</title></svelte:head>

<GenerateReportModal bind:open={showGenerate} onGenerated={load} />

<div class="p-6 max-w-4xl">
  <div class="flex items-center justify-between mb-6">
    <h1 class="text-2xl font-bold text-gray-900">Reports</h1>
    {#if $isSocietyAdmin}
      <button on:click={() => showGenerate = true}
        class="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700">
        Generate Report
      </button>
    {/if}
  </div>

  {#if loading}
    <div class="space-y-3 animate-pulse">
      {#each [1,2,3] as _}
        <div class="h-20 bg-gray-200 rounded-xl"></div>
      {/each}
    </div>
  {:else if reports.length === 0}
    <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
      <p class="text-gray-500 text-sm">No reports generated yet.</p>
      {#if $isSocietyAdmin}
        <button on:click={() => showGenerate = true} class="mt-4 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium">Generate your first report</button>
      {/if}
    </div>
  {:else}
    <div class="space-y-3">
      {#each reports as report}
        <div class="bg-white rounded-xl shadow-sm border border-gray-200 p-5 flex items-center justify-between">
          <div>
            <p class="font-semibold text-gray-900">{typeLabel[report.type] ?? report.type}</p>
            <p class="text-sm text-gray-500 mt-0.5">{report.periodStart} – {report.periodEnd}</p>
            <p class="text-xs text-gray-400 mt-0.5">Generated {formatDate(report.createdAt)}</p>
          </div>
          <a href={report.driveWebViewLink} target="_blank" rel="noopener"
            class="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50">
            View in Drive →
          </a>
        </div>
      {/each}
    </div>
  {/if}
</div>
