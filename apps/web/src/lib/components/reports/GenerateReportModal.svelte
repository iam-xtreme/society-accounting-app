<script lang="ts">
  import Modal from '$lib/components/shared/Modal.svelte';
  import type { ReportType } from '@society-app/shared';
  import { reportsApi } from '$lib/api/reports';
  import { toast } from '$lib/stores/ui';
  import { activeSocietyId } from '$lib/stores/society';

  export let open = false;
  export let onGenerated: () => void = () => {};

  let type: ReportType = 'income_statement';
  let periodStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
  let periodEnd = new Date().toISOString().split('T')[0];
  let generating = false;

  async function generate() {
    if (!$activeSocietyId) return;
    generating = true;
    try {
      await reportsApi.generate($activeSocietyId, { type, periodStart, periodEnd });
      toast.success('Report generated and saved to Google Drive');
      open = false;
      onGenerated();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to generate report');
    } finally {
      generating = false;
    }
  }
</script>

<Modal {open} title="Generate Report" onClose={() => open = false}>
  <form on:submit|preventDefault={generate} class="space-y-4">
    <div>
      <label for="report-type" class="block text-sm font-medium text-gray-700 mb-1">Report Type</label>
      <select id="report-type" bind:value={type} class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
        <option value="income_statement">Income Statement</option>
        <option value="balance_sheet">Balance Sheet</option>
        <option value="cash_flow">Cash Flow Statement</option>
      </select>
    </div>
    <div class="grid grid-cols-2 gap-3">
      <div>
        <label for="period-start" class="block text-sm font-medium text-gray-700 mb-1">From</label>
        <input id="period-start" type="date" bind:value={periodStart} required class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
      </div>
      <div>
        <label for="period-end" class="block text-sm font-medium text-gray-700 mb-1">To</label>
        <input id="period-end" type="date" bind:value={periodEnd} required class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
      </div>
    </div>
    <div class="flex gap-3 pt-2">
      <button type="button" on:click={() => open = false} class="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50">Cancel</button>
      <button type="submit" disabled={generating} class="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50">
        {generating ? 'Generating…' : 'Generate'}
      </button>
    </div>
  </form>
</Modal>
