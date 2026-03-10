<script lang="ts">
  import Modal from '$lib/components/shared/Modal.svelte';
  import type { TransactionCategory, Transaction } from '@society-app/shared';
  import { transactionsApi } from '$lib/api/transactions';
  import { toast } from '$lib/stores/ui';
  import { activeSocietyId } from '$lib/stores/society';

  export let open = false;
  export let categories: TransactionCategory[] = [];
  export let editTransaction: Transaction | null = null;
  export let onSaved: () => void = () => {};

  let type: 'income' | 'expense' | 'transfer' = 'income';
  let amount = '';
  let description = '';
  let categoryId = '';
  let transactionDate = new Date().toISOString().split('T')[0];
  let referenceNumber = '';
  let saving = false;

  $: if (editTransaction) {
    type = editTransaction.type;
    amount = editTransaction.amount;
    description = editTransaction.description;
    categoryId = editTransaction.categoryId ?? '';
    transactionDate = editTransaction.transactionDate;
    referenceNumber = editTransaction.referenceNumber ?? '';
  }

  $: filteredCategories = categories.filter(c => c.type === type || type === 'transfer');

  async function save() {
    if (!$activeSocietyId || !amount || !description || !transactionDate) return;
    saving = true;
    try {
      const dto = { type, amount: parseFloat(amount), description, transactionDate, categoryId: categoryId || undefined, referenceNumber: referenceNumber || undefined };
      if (editTransaction) {
        await transactionsApi.update($activeSocietyId, editTransaction.id, dto);
        toast.success('Transaction updated');
      } else {
        await transactionsApi.create($activeSocietyId, dto);
        toast.success('Transaction saved');
      }
      open = false;
      onSaved();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to save transaction');
    } finally {
      saving = false;
    }
  }
</script>

<Modal {open} title={editTransaction ? 'Edit Transaction' : 'New Transaction'} onClose={() => open = false}>
  <form on:submit|preventDefault={save} class="space-y-4">
    <div>
      <label for="txn-type" class="block text-sm font-medium text-gray-700 mb-1">Type</label>
      <select id="txn-type" bind:value={type} class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
        <option value="income">Income</option>
        <option value="expense">Expense</option>
        <option value="transfer">Transfer</option>
      </select>
    </div>
    <div>
      <label for="txn-amount" class="block text-sm font-medium text-gray-700 mb-1">Amount (INR)</label>
      <input id="txn-amount" type="number" step="0.01" min="0.01" bind:value={amount} required placeholder="0.00"
        class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
    </div>
    <div>
      <label for="txn-desc" class="block text-sm font-medium text-gray-700 mb-1">Description</label>
      <input id="txn-desc" type="text" bind:value={description} required placeholder="e.g. Monthly maintenance - Unit 4B"
        class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
    </div>
    <div>
      <label for="txn-date" class="block text-sm font-medium text-gray-700 mb-1">Date</label>
      <input id="txn-date" type="date" bind:value={transactionDate} required class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
    </div>
    {#if filteredCategories.length > 0}
      <div>
        <label for="txn-category" class="block text-sm font-medium text-gray-700 mb-1">Category</label>
        <select id="txn-category" bind:value={categoryId} class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm">
          <option value="">— None —</option>
          {#each filteredCategories as cat}
            <option value={cat.id}>{cat.name}</option>
          {/each}
        </select>
      </div>
    {/if}
    <div>
      <label for="txn-ref" class="block text-sm font-medium text-gray-700 mb-1">Reference Number (optional)</label>
      <input id="txn-ref" type="text" bind:value={referenceNumber} placeholder="e.g. REC-2026-001"
        class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm" />
    </div>
    <div class="flex gap-3 pt-2">
      <button type="button" on:click={() => open = false} class="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50">Cancel</button>
      <button type="submit" disabled={saving} class="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50">
        {saving ? 'Saving…' : 'Save'}
      </button>
    </div>
  </form>
</Modal>
