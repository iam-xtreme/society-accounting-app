<script lang="ts">
  import Sidebar from '$lib/components/layout/Sidebar.svelte';
  import Topbar from '$lib/components/layout/Topbar.svelte';
  import Toast from '$lib/components/shared/Toast.svelte';
</script>

<div class="flex h-screen overflow-hidden bg-gray-50">
  <Sidebar />
  <div class="flex flex-col flex-1 min-w-0">
    <Topbar />
    <main class="flex-1 overflow-y-auto">
      <slot />
    </main>
  </div>
</div>
<Toast />
