<script lang="ts">
  import type { ModelSummary } from '../models/library';

  let {
    savedModels,
    ready,
    importing,
    importStatus,
    error,
    notice,
    storageAvailable,
    fileName,
    formatBytes,
    onImport,
    onCancelImport,
    onOpenSavedModel,
    onRemoveSavedModel
  }: {
    savedModels: ModelSummary[];
    ready: boolean;
    importing: boolean;
    importStatus: string;
    error: string;
    notice: string;
    storageAvailable: boolean;
    fileName: string;
    formatBytes: (bytes: number) => string;
    onImport: (file: File) => void;
    onCancelImport: () => void;
    onOpenSavedModel: (id: string) => void;
    onRemoveSavedModel: (id: string) => void;
  } = $props();

  let fileInput: HTMLInputElement;

  function handleFileChange(event: Event) {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (file) onImport(file);
    input.value = '';
  }
</script>

<section class="rounded-[20px] border border-white/[0.08] bg-[#17181d] p-5" aria-labelledby="personal-library-heading">
  <div class="flex items-center justify-between">
    <p class="text-[10px] font-semibold uppercase tracking-[.18em] text-[#a99bdf]">Your library</p>
    <span class="rounded-full border border-white/10 px-2 py-1 text-[10px] text-[#aaa6b7]">{savedModels.length} saved</span>
  </div>
  <h2 id="personal-library-heading" class="mt-2 text-lg font-semibold tracking-[-.04em]">Your models, close at hand.</h2>
  <p class="mt-2 text-xs leading-5 text-[#92909b]">Saved in this browser on this device. Nothing is uploaded. Browser data can be cleared, so keep your original files too.</p>
  <button
    type="button"
    onclick={() => fileInput.click()}
    disabled={!ready}
    class="mt-5 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#c0b1ff] px-4 py-3 text-xs font-semibold text-[#211d2d] transition hover:bg-[#d2c8ff] disabled:cursor-not-allowed disabled:opacity-50"
  >＋ Import a model</button>
  <input
    bind:this={fileInput}
    class="hidden"
    type="file"
    accept=".glb,.gltf,.obj,.stl,.step,.stp"
    onchange={handleFileChange}
  />
  {#if importing}
    <div class="mt-4 rounded-xl border border-[#b6a4ff35] bg-[#b6a4ff0c] p-3" role="status" aria-live="polite" aria-busy="true">
      <div class="flex items-center justify-between gap-3">
        <span class="min-w-0 text-xs text-[#d8d0f4]">{importStatus}</span>
        <button type="button" onclick={onCancelImport} class="shrink-0 rounded-lg border border-white/15 px-3 py-2 text-[10px] font-semibold text-[#e8e5ef] transition hover:bg-white/10">Cancel</button>
      </div>
      <div class="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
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
  {#if fileName}
    <div class="mt-4 flex items-center justify-between gap-2 rounded-lg bg-white/[.045] px-3 py-2">
      <span class="truncate text-[11px] text-[#c9c5d2]">{fileName}</span>
      <span class="text-[10px] text-[#83d8a8]">Loaded</span>
    </div>
  {/if}
  <div class="mt-4 border-t border-white/[.07] pt-3">
    {#if savedModels.length === 0}
      <p class="py-3 text-xs leading-5 text-[#aaa6b7]">No saved models yet. Import a GLB, GLTF, OBJ or STL file to add one.</p>
    {:else}
      <ul class="space-y-2">
        {#each savedModels as model (model.id)}
          <li class="flex items-center gap-2 rounded-xl bg-white/[.035] p-2">
            <button
              type="button"
              class="min-w-0 min-h-11 flex-1 text-left"
              onclick={() => onOpenSavedModel(model.id)}
              aria-label={`Open ${model.name}`}
            >
              <span class="block truncate text-xs font-medium text-[#d9d6e0]">{model.name}</span>
              <span class="mt-1 block text-[10px] uppercase tracking-[.12em] text-[#aaa6b7]">{model.format} · {formatBytes(model.size)}</span>
            </button>
            <button
              type="button"
              class="min-h-11 rounded-lg px-2 py-2 text-[10px] text-[#a49eaf] transition hover:bg-white/[.07] hover:text-[#ffaaaa]"
              onclick={() => onRemoveSavedModel(model.id)}
              aria-label={`Remove ${model.name} from library`}
            >Remove</button>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</section>
