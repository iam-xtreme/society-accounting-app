<script lang="ts">
  import { afterNavigate, goto } from '$app/navigation';
  import { activeSociety, activeSocietyId, isSocietyAdmin } from '$lib/stores/society';
  import { societiesApi } from '$lib/api/societies';
  import { toast } from '$lib/stores/ui';

  let name = '';
  let registrationNumber = '';
  let address = '';
  let saving = false;
  let loaded = false;

  function loadFromStore() {
    if ($activeSociety) {
      name = $activeSociety.name;
      registrationNumber = $activeSociety.registrationNumber ?? '';
      address = $activeSociety.address ?? '';
      loaded = true;
    }
  }

  async function save() {
    if (!$activeSocietyId) return;
    saving = true;
    try {
      await societiesApi.update($activeSocietyId, {
        name: name.trim() || undefined,
        registrationNumber: registrationNumber.trim() || undefined,
        address: address.trim() || undefined,
      });
      toast.success('Settings saved');
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to save settings');
    } finally {
      saving = false;
    }
  }

  $: $activeSociety, loadFromStore();
  afterNavigate(() => loadFromStore());
</script>

<svelte:head><title>Society Settings — Society Reporting</title></svelte:head>

<div class="p-6 max-w-2xl">
  <h1 class="text-2xl font-bold text-gray-900 mb-6">Society Settings</h1>

  {#if !$isSocietyAdmin}
    <div class="bg-yellow-50 border border-yellow-200 rounded-lg p-4 text-sm text-yellow-800">
      You need Society Admin role to edit these settings.
    </div>
  {:else if loaded}
    <form on:submit|preventDefault={save} class="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-5">
      <div>
        <label for="soc-name" class="block text-sm font-medium text-gray-700 mb-1">Society Name</label>
        <input
          id="soc-name"
          type="text"
          bind:value={name}
          required
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label for="soc-reg" class="block text-sm font-medium text-gray-700 mb-1">Registration Number <span class="text-gray-400 font-normal">(optional)</span></label>
        <input
          id="soc-reg"
          type="text"
          bind:value={registrationNumber}
          placeholder="e.g. REG-2020-001"
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label for="soc-addr" class="block text-sm font-medium text-gray-700 mb-1">Address <span class="text-gray-400 font-normal">(optional)</span></label>
        <textarea
          id="soc-addr"
          bind:value={address}
          rows="3"
          placeholder="Full address of the society"
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none"
        ></textarea>
      </div>

      <div class="pt-2 border-t border-gray-100">
        <div class="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            class="px-5 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </div>
      </div>
    </form>

    <!-- Google Drive section (read-only info) -->
    <div class="mt-6 bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h2 class="text-base font-semibold text-gray-900 mb-1">Google Drive Integration</h2>
      {#if $activeSociety?.isDriveLinked}
        <div class="flex items-center gap-2 text-sm text-green-700">
          <span class="w-2 h-2 rounded-full bg-green-500 inline-block"></span>
          Drive linked — documents and reports are saved to Google Drive automatically.
        </div>
      {:else}
        <p class="text-sm text-gray-500">Google Drive is not linked. Documents and report exports require Drive integration.</p>
      {/if}
    </div>
  {:else}
    <p class="text-gray-500 text-sm">Loading…</p>
  {/if}
</div>
