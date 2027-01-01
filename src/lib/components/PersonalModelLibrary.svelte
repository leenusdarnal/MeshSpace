<script lang="ts">
  import type { ModelSummary } from '../models/library';

  let {
    savedModels,
    ready,
    loading,
    storageAvailable,
    storageError,
    fileName,
    formatBytes,
    onImportRequest,
    onOpenSavedModel,
    onRemoveSavedModel
  }: {
    savedModels: ModelSummary[];
    ready: boolean;
    loading: boolean;
    storageAvailable: boolean;
    storageError: string;
    fileName: string;
    formatBytes: (bytes: number) => string;
    onImportRequest: () => void;
    onOpenSavedModel: (id: string) => void | Promise<void>;
    onRemoveSavedModel: (id: string) => boolean | Promise<boolean>;
  } = $props();

  let pendingRemovalId = $state<string | null>(null);
  let openingId = $state<string | null>(null);
  let removingId = $state<string | null>(null);

  function formatSavedAt(timestamp: number) {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    }).format(new Date(timestamp));
  }

  async function openModel(id: string) {
    if (openingId || removingId) return;
    openingId = id;
    try {
      await onOpenSavedModel(id);
    } finally {
      openingId = null;
    }
  }

  async function confirmRemoval(id: string) {
    if (removingId) return;
    removingId = id;
    try {
      const removed = await onRemoveSavedModel(id);
      if (removed) pendingRemovalId = null;
    } finally {
      removingId = null;
    }
  }
</script>

<section class="meshspace-library-panel rounded-[20px] border border-white/[0.08] bg-[#17181d] p-5" aria-labelledby="personal-library-heading" aria-busy={loading}>
  <div class="flex items-center justify-between gap-3">
    <p class="text-[10px] font-semibold uppercase tracking-[.18em] text-[#a99bdf]">Your library</p>
    <span class="rounded-full border border-white/10 px-2 py-1 text-[10px] tabular-nums text-[#aaa6b7]" aria-live="polite">
      {#if loading}Loading…{:else}{savedModels.length} {savedModels.length === 1 ? 'saved model' : 'saved models'}{/if}
    </span>
  </div>
  <h2 id="personal-library-heading" class="mt-2 text-lg font-semibold tracking-[-.04em]">Saved models</h2>
  <p class="mt-2 text-xs leading-5 text-[#92909b]">Saved on this device. Nothing is uploaded.</p>
  <details class="meshspace-library-storage-details mt-2 text-[10px] leading-5 text-[#aaa6b7]">
    <summary class="min-h-8 w-fit cursor-pointer rounded-md py-1 underline decoration-white/30 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">Storage details</summary>
    <p class="mt-1">Browser data can be cleared when site data is removed. Keep your original model files as a backup.</p>
  </details>
  <button
    type="button"
    onclick={onImportRequest}
    disabled={!ready}
    class="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#c0b1ff] px-4 py-3 text-xs font-semibold text-[#211d2d] transition hover:bg-[#d2c8ff] disabled:cursor-not-allowed disabled:bg-[#8f83bb]"
  >＋ Import a model</button>
  {#if fileName}
    <div class="meshspace-library-file-row mt-4 flex min-w-0 items-center justify-between gap-2 rounded-lg bg-white/[.045] px-3 py-2">
      <span class="meshspace-library-file-name min-w-0 truncate text-[11px] text-[#c9c5d2]" title={fileName}>{fileName}</span>
      <span class="meshspace-library-loaded shrink-0 text-[10px] text-[#83d8a8]">Loaded</span>
    </div>
  {/if}
  <div class="mt-4 border-t border-white/[.07] pt-3">
    {#if !storageAvailable}
      <p role="status" class="py-3 text-xs leading-5 text-[#f2c58b]">
        {storageError || 'The local library is unavailable in this browser.'} You can still open models for this session.
      </p>
    {:else if loading}
      <p role="status" aria-live="polite" class="py-3 text-xs leading-5 text-[#aaa6b7]">Loading your models…</p>
    {:else if savedModels.length === 0}
      <div class="py-3">
        <p class="text-xs font-medium text-[#d9d6e0]">No saved models yet.</p>
        <p class="mt-1 text-[10px] leading-5 text-[#aaa6b7]">Import a file to keep a local copy here.</p>
        <p class="mt-2 text-[9px] uppercase tracking-[.12em] text-[#aaa6b7]">GLB · GLTF · OBJ · STL</p>
      </div>
    {:else}
      <ul class="space-y-2" aria-label="Saved models">
        {#each savedModels as model (model.id)}
          <li class="meshspace-library-model-row min-w-0 rounded-xl bg-white/[.035] p-2">
            <div class="flex min-w-0 items-center gap-2">
              <button
                type="button"
                class="min-w-0 min-h-11 flex-1 text-left disabled:cursor-wait disabled:opacity-60"
                onclick={() => void openModel(model.id)}
                disabled={openingId !== null || removingId !== null}
                aria-label={fileName === model.name ? `Open ${model.name} (currently open)` : `Open ${model.name}`}
                aria-current={fileName === model.name ? 'true' : undefined}
                title={model.name}
              >
                <span class="meshspace-library-model-name block truncate text-xs font-medium text-[#d9d6e0]">{model.name}</span>
                <span class="mt-1 block text-[10px] uppercase tracking-[.08em] text-[#aaa6b7]">{model.format} · {formatBytes(model.size)} · Saved {formatSavedAt(model.savedAt)}</span>
              </button>
              {#if openingId === model.id}
                <span role="status" class="shrink-0 px-2 text-[10px] text-[#c9c0e8]">Opening…</span>
              {:else if fileName === model.name}
                <span class="meshspace-library-loaded shrink-0 px-2 text-[10px] text-[#83d8a8]">Open</span>
              {/if}
            </div>
            {#if pendingRemovalId === model.id}
              <div class="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-black/10 px-2.5 py-2" role="group" aria-label={`Remove ${model.name}?`}>
                <span class="min-w-0 flex-1 text-[10px] leading-4 text-[#c9c5d2]">Remove this saved copy?</span>
                <div class="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    class="min-h-11 rounded-lg px-2.5 text-[10px] font-semibold text-[#c9c5d2] hover:bg-white/[.08] focus-visible:outline focus-visible:outline-2"
                    onclick={() => (pendingRemovalId = null)}
                    disabled={removingId !== null}
                  >Cancel</button>
                  <button
                    type="button"
                    class="min-h-11 rounded-lg border border-[#e89b9b]/40 px-2.5 text-[10px] font-semibold text-[#ffb0b0] hover:bg-[#e89b9b]/10 focus-visible:outline focus-visible:outline-2 disabled:opacity-50"
                    onclick={() => void confirmRemoval(model.id)}
                    disabled={removingId !== null}
                    aria-label={`Confirm remove ${model.name} from library`}
                  >{removingId === model.id ? 'Removing…' : 'Confirm remove'}</button>
                </div>
              </div>
            {:else}
              <div class="mt-1 flex justify-end">
                <button
                  type="button"
                  class="meshspace-library-remove min-h-11 rounded-lg px-2 py-2 text-[10px] text-[#a49eaf] transition hover:bg-white/[.07] hover:text-[#ffaaaa] disabled:opacity-50"
                  onclick={() => (pendingRemovalId = model.id)}
                  disabled={openingId !== null || removingId !== null}
                  aria-label={`Remove ${model.name} from library`}
                >Remove</button>
              </div>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</section>
