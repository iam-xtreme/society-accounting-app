<script lang="ts">
  import { page } from '$app/stores';
</script>

<svelte:head><title>Error — Society Reporting</title></svelte:head>

<div class="min-h-screen flex items-center justify-center bg-gray-50 p-6">
  <div class="bg-white rounded-xl shadow-sm border border-red-200 p-8 max-w-md w-full text-center">
    <div class="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
      <span class="text-red-600 text-xl font-bold">!</span>
    </div>
    <h1 class="text-lg font-semibold text-gray-900 mb-2">Something went wrong</h1>
    <p class="text-sm text-gray-500 mb-6">
      {$page.error?.message ?? 'An unexpected error occurred. Please try again.'}
    </p>
    <div class="flex gap-3 justify-center">
      <a href="/dashboard" class="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700">
        Go to Dashboard
      </a>
      <button
        on:click={() => window.location.reload()}
        class="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50"
      >
        Retry
      </button>
    </div>
  </div>
</div>
