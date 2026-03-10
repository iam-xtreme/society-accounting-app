<script lang="ts">
  import { PUBLIC_API_URL } from '$env/static/public';
  import { authApi } from '$lib/api/auth';
  import { goto } from '$app/navigation';

  function signInWithGoogle() {
    window.location.href = `${PUBLIC_API_URL}/auth/google`;
  }

  let email = '';
  let password = '';
  let error = '';
  let loading = false;

  async function localLogin() {
    if (!email || !password) return;
    loading = true;
    error = '';
    try {
      await authApi.localLogin(email, password);
      goto('/dashboard');
    } catch (e: unknown) {
      error = e instanceof Error ? e.message : 'Invalid email or password';
    } finally {
      loading = false;
    }
  }
</script>

<svelte:head>
  <title>Sign In — Society Reporting App</title>
</svelte:head>

<div class="min-h-screen flex items-center justify-center bg-gray-50">
  <div class="max-w-md w-full space-y-6 p-8 bg-white rounded-xl shadow-md">
    <div class="text-center">
      <h1 class="text-3xl font-bold text-gray-900">Society Reporting</h1>
      <p class="mt-2 text-gray-600">Financial management for housing societies</p>
    </div>

    <!-- Google Sign-In -->
    <button
      on:click={signInWithGoogle}
      class="w-full flex items-center justify-center gap-3 px-4 py-3 border border-gray-300
             rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition-colors"
    >
      <svg class="w-5 h-5" viewBox="0 0 24 24">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
      </svg>
      Sign in with Google
    </button>

    {#if import.meta.env.DEV}
    <!-- Divider -->
    <div class="relative">
      <div class="absolute inset-0 flex items-center">
        <div class="w-full border-t border-gray-200"></div>
      </div>
      <div class="relative flex justify-center text-xs text-gray-400">
        <span class="px-3 bg-white">or local test account</span>
      </div>
    </div>

    <!-- Local / password login -->
    <form on:submit|preventDefault={localLogin} class="space-y-3">
      {#if error}
        <p class="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</p>
      {/if}
      <div>
        <label for="login-email" class="block text-xs font-medium text-gray-500 mb-1">Email</label>
        <input
          id="login-email"
          type="email"
          bind:value={email}
          required
          placeholder="society-admin@local.test"
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>
      <div>
        <label for="login-password" class="block text-xs font-medium text-gray-500 mb-1">Password</label>
        <input
          id="login-password"
          type="password"
          bind:value={password}
          required
          placeholder="Test@1234"
          class="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        class="w-full px-4 py-2 bg-gray-800 text-white rounded-lg text-sm font-medium
               hover:bg-gray-700 disabled:opacity-50 transition-colors"
      >
        {loading ? 'Signing in…' : 'Sign in'}
      </button>
    </form>

    <!-- Hint box -->
    <details class="text-xs text-gray-500 border border-dashed border-gray-200 rounded-lg p-3">
      <summary class="cursor-pointer font-medium text-gray-600">Test accounts (password: Test@1234)</summary>
      <ul class="mt-2 space-y-1 font-mono">
        <li>app-admin@local.test — App Admin</li>
        <li>society-admin@local.test — Society Admin</li>
        <li>member@local.test — Member</li>
        <li>auditor@local.test — Auditor</li>
      </ul>
    </details>
    {/if}

    <p class="text-center text-sm text-gray-500">
      Production access is by invitation only.
    </p>
  </div>
</div>
