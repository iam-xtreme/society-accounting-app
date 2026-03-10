<script lang="ts">
  export let variant: 'income' | 'expense' | 'transfer' | 'admin' | 'member' | 'auditor' = 'member';

  const styles = {
    income: 'bg-green-100 text-green-800',
    expense: 'bg-red-100 text-red-800',
    transfer: 'bg-blue-100 text-blue-800',
    admin: 'bg-purple-100 text-purple-800',
    member: 'bg-gray-100 text-gray-700',
    auditor: 'bg-yellow-100 text-yellow-800',
  };
</script>

<span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium {styles[variant]}">
  <slot />
</span>
