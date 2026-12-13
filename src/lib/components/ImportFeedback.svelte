<script lang="ts">
  let {
    importing,
    importStatus,
    error,
    notice,
    storageAvailable,
    onCancelImport
  }: {
    importing: boolean;
    importStatus: string;
    error: string;
    notice: string;
    storageAvailable: boolean;
    onCancelImport: () => void;
  } = $props();
</script>

{#if importing}
  <div class="mt-4 rounded-xl border border-[#b6a4ff35] bg-[#b6a4ff0c] p-3" role="status" aria-live="polite" aria-busy="true">
    <div class="flex items-center justify-between gap-3">
      <span class="min-w-0 text-xs text-[#d8d0f4]">{importStatus}</span>
      <button type="button" onclick={onCancelImport} class="min-h-11 shrink-0 rounded-lg border border-white/15 px-3 py-2 text-[10px] font-semibold text-[#e8e5ef] transition hover:bg-white/10">Cancel</button>
    </div>
    <div class="mt-3 h-1 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
      <div class="h-full w-1/3 animate-pulse rounded-full bg-[#c0b1ff]"></div>
    </div>
    <p class="mt-2 text-[9px] leading-4 text-[#aaa6b7]">Import stages are shown without inventing a percentage. Your current model stays open until the new one is ready.</p>
  </div>
{/if}
{#if error}
  <p role="alert" class="mt-3 break-words text-xs leading-5 text-[#ff9e9e]">{error}</p>
{/if}
{#if notice}
  <p aria-live="polite" class="mt-3 break-words text-xs leading-5 text-[#c1b7e8]">{notice}</p>
{/if}
{#if !storageAvailable}
  <p class="mt-3 text-xs leading-5 text-[#f2c58b]">Local library is unavailable. You can still open a model for this session.</p>
{/if}
