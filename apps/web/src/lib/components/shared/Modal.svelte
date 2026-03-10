<script lang="ts">
  export let open = false;
  export let title = '';
  export let onClose: () => void = () => { open = false; };
</script>

{#if open}
  <div class="fixed inset-0 z-50 flex items-center justify-center">
    <div class="absolute inset-0 bg-black/40" on:click={onClose} role="presentation"></div>
    <div class="relative bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
      <div class="flex items-center justify-between p-5 border-b border-gray-200">
        <h2 class="text-lg font-semibold text-gray-900">{title}</h2>
        <button on:click={onClose} class="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
      </div>
      <div class="p-5">
        <slot />
      </div>
    </div>
  </div>
{/if}
