<script lang="ts">
  import type { PresetModel } from '../models/presets';
  import type { Component } from 'svelte';

  type PresetCacheBusyAction = 'save' | 'remove' | null;

  let {
    presets,
    loading,
    error,
    search,
    activePreset,
    offlinePresetIds,
    cacheBusyId,
    cacheBusyAction,
    isReady,
    isImporting,
    formatBytes,
    onSearchChange,
    onRetry,
    onOpen,
    onSaveOffline,
    onRemoveOffline
  }: {
    presets: PresetModel[];
    loading: boolean;
    error: string;
    search: string;
    activePreset: PresetModel | null;
    offlinePresetIds: string[];
    cacheBusyId: string | null;
    cacheBusyAction: PresetCacheBusyAction;
    isReady: boolean;
    isImporting: boolean;
    formatBytes: (bytes: number) => string;
    onSearchChange: (value: string) => void;
    onRetry: () => void;
    onOpen: (preset: PresetModel) => void;
    onSaveOffline: (preset: PresetModel) => void;
    onRemoveOffline: (preset: PresetModel) => void;
  } = $props();

  let ModelSourceBrowserComponent = $state<Component | null>(null);
  let sourceBrowserLoading = $state(false);
  let sourceBrowserError = $state('');

  async function openSourceBrowser() {
    if (ModelSourceBrowserComponent || sourceBrowserLoading) return;
    sourceBrowserLoading = true;
    sourceBrowserError = '';
    try {
      ModelSourceBrowserComponent = (await import('./ModelSourceBrowser.svelte')).default;
    } catch {
      sourceBrowserError = 'The source directory could not be loaded. Try again.';
    } finally {
      sourceBrowserLoading = false;
    }
  }

  const INITIAL_PRESET_LIMIT = 6;
  const PRESET_PAGE_SIZE = 6;
  type PresetSort = 'featured' | 'name-asc' | 'name-desc' | 'category';
  let visibleCount = $state(INITIAL_PRESET_LIMIT);
  let selectedCategory = $state('all');
  let selectedSort = $state<PresetSort>('featured');
  let categories = $derived(
    [...new Set(presets.map((preset) => preset.category))].sort((a, b) =>
      a.localeCompare(b, 'en', { sensitivity: 'base' })
    )
  );
  let filteredPresets = $derived.by(() => {
    const query = search.trim().toLowerCase();
    const matching = presets.filter((preset) => {
      const matchesSearch = `${preset.name} ${preset.description} ${preset.category}`
        .toLowerCase()
        .includes(query);
      const matchesCategory = selectedCategory === 'all' || preset.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
    const compareNames = (a: PresetModel, b: PresetModel) =>
      a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }) || a.id.localeCompare(b.id);

    if (selectedSort === 'name-asc') matching.sort(compareNames);
    if (selectedSort === 'name-desc') matching.sort((a, b) => compareNames(b, a));
    if (selectedSort === 'category') {
      matching.sort(
        (a, b) =>
          a.category.localeCompare(b.category, 'en', { sensitivity: 'base' }) ||
          compareNames(a, b)
      );
    }
    return matching;
  });
  let visiblePresets = $derived(filteredPresets.slice(0, visibleCount));

  function updateSearch(value: string) {
    visibleCount = INITIAL_PRESET_LIMIT;
    onSearchChange(value);
  }
</script>

<section class="rounded-[20px] border border-white/[0.08] bg-[#17181d] p-5" aria-labelledby="preset-models-heading">
  <div class="flex items-center justify-between gap-2">
    <p class="text-[10px] font-semibold uppercase tracking-[.18em] text-[#a99bdf]">Public catalogue</p>
    <span class="rounded-full border border-white/10 px-2 py-1 text-[10px] tabular-nums text-[#aaa6b7]">{visiblePresets.length} of {filteredPresets.length} shown</span>
  </div>
  <h2 id="preset-models-heading" class="mt-2 text-lg font-semibold tracking-[-.04em]">Preset models</h2>
  <p class="mt-1 text-xs leading-5 text-[#92909b]">Reviewed public models maintained in this repository. They stay separate from your private uploads.</p>
  {#if presets.length > 0}
    <label class="mt-4 block">
      <span class="sr-only">Search preset models</span>
      <input
        value={search}
        oninput={(event) => updateSearch(event.currentTarget.value)}
        type="search"
        placeholder="Search presets…"
        aria-label="Search preset models"
        class="min-h-10 w-full rounded-xl border border-white/10 bg-[#101114] px-3 text-xs text-white placeholder:text-[#6f6b78] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c0b1ff]"
      />
    </label>
    <div class="mt-3 grid grid-cols-2 gap-2">
      <label class="min-w-0">
        <span class="mb-1 block text-[9px] font-semibold uppercase tracking-[.12em] text-[#8f8b99]">Category</span>
        <select
          aria-label="Filter presets by category"
          value={selectedCategory}
          onchange={(event) => {
            selectedCategory = event.currentTarget.value;
            visibleCount = INITIAL_PRESET_LIMIT;
          }}
          class="min-h-10 w-full min-w-0 rounded-lg border border-white/10 bg-[#101114] px-2 text-[10px] text-[#e8e5ef] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c0b1ff]"
        >
          <option value="all">All categories</option>
          {#each categories as category}
            <option value={category}>{category.charAt(0).toUpperCase() + category.slice(1)}</option>
          {/each}
        </select>
      </label>
      <label class="min-w-0">
        <span class="mb-1 block text-[9px] font-semibold uppercase tracking-[.12em] text-[#8f8b99]">Sort by</span>
        <select
          aria-label="Sort presets"
          value={selectedSort}
          onchange={(event) => {
            selectedSort = event.currentTarget.value as PresetSort;
            visibleCount = INITIAL_PRESET_LIMIT;
          }}
          class="min-h-10 w-full min-w-0 rounded-lg border border-white/10 bg-[#101114] px-2 text-[10px] text-[#e8e5ef] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c0b1ff]"
        >
          <option value="featured">Featured</option>
          <option value="name-asc">Name A–Z</option>
          <option value="name-desc">Name Z–A</option>
          <option value="category">Category</option>
        </select>
      </label>
    </div>
  {/if}
  {#if loading}
    <p class="mt-4 rounded-xl bg-white/[.035] p-3 text-xs text-[#aaa6b7]" role="status">Loading the public model catalogue…</p>
  {:else if error}
    <div class="mt-4 rounded-xl border border-[#ff9e9e33] bg-[#ff9e9e0b] p-3" role="alert">
      <p class="text-xs leading-5 text-[#ffb2b2]">{error}</p>
      <button type="button" onclick={onRetry} class="mt-3 min-h-9 rounded-lg border border-white/10 px-3 text-[11px] font-semibold text-[#e8e5ef] hover:bg-white/10">Retry</button>
    </div>
  {:else if presets.length === 0}
    <div class="mt-4 rounded-xl border border-dashed border-white/10 bg-white/[.02] p-4">
      <div class="grid size-10 place-items-center rounded-xl bg-[#b6a4ff18] text-[#d2c8ff]" aria-hidden="true">
        <svg viewBox="0 0 24 24" class="size-5" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m12 2 9 5v10l-9 5-9-5V7l9-5Z"/><path d="m3.5 7.2 8.5 5 8.5-5M12 12v10"/></svg>
      </div>
      <p class="mt-3 text-sm font-semibold text-[#e8e5ef]">The public catalogue is ready for its first models.</p>
      <p class="mt-2 text-xs leading-5 text-[#aaa6b7]">No community-reviewed presets have been added yet. Your own imports remain private in My models below.</p>
      <a href="https://github.com/leenusdarnal/MeshSpace/blob/main/docs/MODEL-CONTRIBUTIONS.md" target="_blank" rel="noreferrer" class="mt-3 inline-flex min-h-10 items-center text-xs font-semibold text-[#cfc4ff] underline decoration-[#cfc4ff66] underline-offset-4 hover:text-white">Read how to contribute a model ↗</a>
    </div>
  {:else if filteredPresets.length === 0}
    <p class="mt-4 rounded-xl bg-white/[.035] p-3 text-xs text-[#aaa6b7]">No presets match “{search}”. Try another search.</p>
  {:else}
    <ul class="mt-4 space-y-2">
      {#each visiblePresets as preset (preset.id)}
        <li class="rounded-xl border border-white/[.07] bg-white/[.025] p-3">
          <div class="flex items-start gap-3">
            {#if preset.previewUrl}
              <img src={preset.previewUrl} alt="" loading="lazy" class="size-14 shrink-0 rounded-lg border border-white/10 bg-[#101114] object-cover" />
            {:else}
              <div class="grid size-14 shrink-0 place-items-center rounded-lg border border-white/10 bg-[#101114] text-[#c0b1ff]" aria-hidden="true">◇</div>
            {/if}
            <div class="min-w-0 flex-1">
              <h3 class="truncate text-xs font-semibold text-[#e8e5ef]">{preset.name}</h3>
              <p class="mt-1 line-clamp-2 text-[10px] leading-4 text-[#aaa6b7]">{preset.description}</p>
              <p class="meshspace-preset-meta mt-1 text-[9px] uppercase tracking-[.1em] text-[#8f8b99]">{preset.category} · GLB · {formatBytes(preset.byteSize)}</p>
            </div>
          </div>
          <div class="preset-card-actions mt-3 grid grid-cols-2 gap-2">
            <button type="button" onclick={() => onOpen(preset)} disabled={!isReady || isImporting || cacheBusyId !== null} class="col-span-2 flex min-h-11 items-center justify-center whitespace-nowrap rounded-lg bg-[#c0b1ff] px-3 text-xs font-semibold text-[#211d2d] transition hover:bg-[#d2c8ff] disabled:cursor-not-allowed">Open preset</button>
            <a href={preset.assetUrl} download={`${preset.id}.glb`} class="preset-action-secondary flex min-h-11 items-center justify-center whitespace-nowrap rounded-lg border border-white/15 px-2 text-[10px] font-semibold text-[#d7d2e4] transition hover:bg-white/[.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c0b1ff]">Download GLB</a>
            {#if offlinePresetIds.includes(preset.id)}
              <button type="button" onclick={() => onRemoveOffline(preset)} disabled={isImporting || cacheBusyId !== null} class="preset-action-remove min-h-11 whitespace-nowrap rounded-lg border border-[#83d8a855] px-2 text-[11px] font-semibold text-[#a5e5be] transition hover:bg-[#83d8a814] disabled:cursor-not-allowed disabled:opacity-50">{cacheBusyId === preset.id && cacheBusyAction === 'remove' ? 'Removing…' : 'Remove offline'}</button>
            {:else}
              <button type="button" onclick={() => onSaveOffline(preset)} disabled={isImporting || cacheBusyId !== null} class="preset-action-secondary min-h-11 whitespace-nowrap rounded-lg border border-white/15 px-2 text-[11px] font-semibold text-[#d7d2e4] transition hover:bg-white/[.06] disabled:cursor-not-allowed disabled:opacity-50">{cacheBusyId === preset.id && cacheBusyAction === 'save' ? 'Saving…' : 'Save offline'}</button>
            {/if}
          </div>
          {#if offlinePresetIds.includes(preset.id)}
            <p class="mt-2 text-[9px] text-[#9bdcb1]">Saved on this device for offline viewing</p>
          {/if}
        </li>
      {/each}
    </ul>
    {#if visiblePresets.length < filteredPresets.length}
      <div class="mt-3 flex justify-center">
        <button
          type="button"
          aria-label="Show more presets"
          class="min-h-10 rounded-lg border border-white/10 px-4 text-xs font-semibold text-[#d7d2e4] transition hover:border-[#c0b1ff66] hover:bg-white/[.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c0b1ff]"
          onclick={() => (visibleCount = Math.min(visibleCount + PRESET_PAGE_SIZE, filteredPresets.length))}
        >
          Show more presets <span class="ml-1 text-[#aaa6b7]">({filteredPresets.length - visiblePresets.length} remaining)</span>
        </button>
      </div>
    {/if}
  {/if}
  {#if activePreset}
    <div class="mt-4 border-t border-white/[.07] pt-3" aria-label="Selected preset attribution">
      <p class="text-[9px] font-semibold uppercase tracking-[.14em] text-[#a99bdf]">Selected preset · attribution</p>
      <p class="mt-2 text-[11px] font-semibold text-[#e8e5ef]">{activePreset.creator} · {activePreset.license}</p>
      <p class="mt-1 text-[10px] leading-4 text-[#aaa6b7]">{activePreset.attribution}</p>
      <a href={activePreset.sourceUrl} target="_blank" rel="noreferrer" class="mt-2 inline-flex min-h-9 items-center text-[10px] font-semibold text-[#cfc4ff] underline underline-offset-4">View original source ↗</a>
    </div>
  {/if}
</section>

{#if !ModelSourceBrowserComponent}
  <section class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-white/[0.08] bg-[#17181d] p-4 sm:p-5">
    <div class="min-w-0">
      <p class="text-[10px] font-semibold uppercase tracking-[.18em] text-[#a99bdf]">Additional resources</p>
      <h2 class="mt-1 text-sm font-semibold text-[#f0edf7]">Third-party model sources</h2>
      <p class="mt-1 text-[10px] leading-4 text-[#aaa6b7]">An optional directory of external model libraries. Loaded only when requested.</p>
      {#if sourceBrowserError}
        <p class="mt-2 text-[10px] text-[#ffb2b2]" role="alert">{sourceBrowserError}</p>
      {/if}
    </div>
    <button
      type="button"
      aria-expanded="false"
      aria-controls="model-source-directory-content"
      aria-busy={sourceBrowserLoading}
      disabled={sourceBrowserLoading}
      onclick={() => void openSourceBrowser()}
      class="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-white/10 px-3 text-[11px] font-semibold text-[#d7d2e4] transition hover:border-[#c0b1ff66] hover:bg-white/[.04] disabled:cursor-wait disabled:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c0b1ff]"
    >
      {sourceBrowserLoading ? 'Loading sources…' : sourceBrowserError ? 'Retry source directory' : 'Browse third-party sources'}
    </button>
  </section>
{/if}
<div id="model-source-directory-content" hidden={!ModelSourceBrowserComponent}>
  {#if ModelSourceBrowserComponent}
    <ModelSourceBrowserComponent />
  {/if}
</div>
