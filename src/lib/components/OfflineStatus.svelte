<script lang="ts">
  import { onMount } from 'svelte';

  interface InstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  }

  let isOnline = $state(true);
  let offlineReady = $state(false);
  let canInstall = $state(false);
  let isInstalled = $state(false);
  let installError = $state('');
  let installPrompt: InstallPromptEvent | undefined;

  onMount(() => {
    isOnline = navigator.onLine;
    isInstalled =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;

    const updateOnlineStatus = () => {
      isOnline = navigator.onLine;
    };

    const handleInstallPrompt = (event: Event) => {
      event.preventDefault();
      installPrompt = event as InstallPromptEvent;
      installError = '';
      canInstall = !isInstalled;
    };

    const handleInstalled = () => {
      isInstalled = true;
      canInstall = false;
      installError = '';
      installPrompt = undefined;
    };

    const handleControllerChange = () => {
      offlineReady = true;
    };

    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    window.addEventListener('appinstalled', handleInstalled);

    if ('serviceWorker' in navigator) {
      offlineReady = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);
    }

    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
      window.removeEventListener('appinstalled', handleInstalled);
      navigator.serviceWorker?.removeEventListener('controllerchange', handleControllerChange);
    };
  });

  async function installApp() {
    const prompt = installPrompt;
    if (!prompt) return;

    canInstall = false;
    installPrompt = undefined;
    installError = '';
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === 'accepted') isInstalled = true;
    } catch {
      installError =
        'The install prompt could not be opened. Use your browser menu to install MeshSpace.';
    }
  }
</script>

<div
  class="flex shrink-0 items-center gap-1.5 sm:gap-2"
  role="group"
  aria-live="polite"
  aria-label={isOnline
    ? offlineReady
      ? 'Online. The offline workspace is ready.'
      : 'Online. Preparing offline support.'
    : 'Offline. Models saved in this browser may remain available on this device.'}
>
  <span
    aria-hidden="true"
    class="size-1.5 rounded-full"
    class:bg-[#83d8a8]={isOnline && offlineReady}
    class:bg-[#e7b66d]={isOnline && !offlineReady}
    class:bg-[#ff9e9e]={!isOnline}
  ></span>
  <span class="text-[10px] text-[#8f8c98] sm:text-xs">
    {#if !isOnline}
      Offline
    {:else if offlineReady}
      Offline ready
    {:else}
      Online
    {/if}
  </span>
  {#if canInstall && !isInstalled}
    <button
      type="button"
      onclick={() => void installApp()}
      class="rounded-full border border-[#b6a4ff66] px-2.5 py-1.5 text-[10px] font-semibold text-[#d2c8ff] transition hover:bg-[#b6a4ff18] sm:px-3 sm:text-xs"
    >
      Install
    </button>
  {/if}
  {#if installError}
    <span role="status" class="max-w-48 text-[10px] text-[#e7b66d]">{installError}</span>
  {/if}
</div>
