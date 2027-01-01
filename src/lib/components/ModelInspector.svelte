<script lang="ts">
  import type { ModelStats } from '../models/inspect';

  type ModelPart = { id: number; name: string; visible: boolean };

  let {
    modelStats,
    modelParts,
    modelDimensionNote,
    dimensionAxisLabels,
    partSearch,
    formatDimension,
    formatCount,
    onPartSearchChange,
    onTogglePart,
    onSetAllPartsVisible
  }: {
    modelStats: ModelStats | null;
    modelParts: ModelPart[];
    modelDimensionNote: string;
    dimensionAxisLabels: string[];
    partSearch: string;
    formatDimension: (value: number) => string;
    formatCount: (value: number) => string;
    onPartSearchChange: (value: string) => void;
    onTogglePart: (id: number) => void;
    onSetAllPartsVisible: (visible: boolean) => void;
  } = $props();

  let visibleCount = $derived(modelParts.filter((part) => part.visible).length);
  let filteredParts = $derived(
    modelParts.filter((part) => part.name.toLowerCase().includes(partSearch.trim().toLowerCase()))
  );
</script>

{#if modelStats}
  <section class="rounded-[20px] border border-white/[0.08] bg-[#17181d] p-5" aria-label="Model geometry">
    <p class="text-[10px] font-semibold uppercase tracking-[.18em] text-[#a99bdf]">Model inspector</p>
    <h2 class="mt-2 text-lg font-semibold tracking-[-.04em]">Geometry at a glance</h2>
    <p class="mt-2 text-[11px] leading-5 text-[#92909b]">{modelDimensionNote}</p>
    <div class="mt-4 grid grid-cols-3 gap-2">
      <div class="rounded-lg bg-white/[.045] p-2"><span class="block text-[9px] uppercase tracking-[.12em] text-[#aaa6b7]">{dimensionAxisLabels[0]}</span><span class="mt-1 block text-sm font-semibold tabular-nums">{formatDimension(modelStats.width)}</span></div>
      <div class="rounded-lg bg-white/[.045] p-2"><span class="block text-[9px] uppercase tracking-[.12em] text-[#aaa6b7]">{dimensionAxisLabels[1]}</span><span class="mt-1 block text-sm font-semibold tabular-nums">{formatDimension(modelStats.height)}</span></div>
      <div class="rounded-lg bg-white/[.045] p-2"><span class="block text-[9px] uppercase tracking-[.12em] text-[#aaa6b7]">{dimensionAxisLabels[2]}</span><span class="mt-1 block text-sm font-semibold tabular-nums">{formatDimension(modelStats.depth)}</span></div>
    </div>
    <dl class="mt-3 grid grid-cols-2 gap-x-3 gap-y-3 border-t border-white/[.07] pt-3">
      <div><dt class="text-[10px] text-[#aaa6b7]">Meshes</dt><dd class="mt-1 text-xs font-semibold tabular-nums">{formatCount(modelStats.meshCount)}</dd></div>
      <div><dt class="text-[10px] text-[#aaa6b7]">Materials</dt><dd class="mt-1 text-xs font-semibold tabular-nums">{formatCount(modelStats.materialCount)}</dd></div>
      <div><dt class="text-[10px] text-[#aaa6b7]">Vertices</dt><dd class="mt-1 text-xs font-semibold tabular-nums">{formatCount(modelStats.vertexCount)}</dd></div>
      <div><dt class="text-[10px] text-[#aaa6b7]">Triangles</dt><dd class="mt-1 text-xs font-semibold tabular-nums">{formatCount(modelStats.triangleCount)}</dd></div>
    </dl>
  </section>
{/if}

{#if modelParts.length > 0}
  <section class="rounded-[20px] border border-white/[0.08] bg-[#17181d] p-5" aria-label="Model browser">
    <div class="flex items-center justify-between gap-2">
      <p class="text-[10px] font-semibold uppercase tracking-[.18em] text-[#a99bdf]">Model browser</p>
      <span class="text-[10px] tabular-nums text-[#aaa6b7]">{visibleCount}/{modelParts.length} visible</span>
    </div>
    <div class="mt-3 flex gap-2">
      <button type="button" onclick={() => onSetAllPartsVisible(true)} class="meshspace-inspector-bulk-action min-h-11 rounded-lg border border-white/10 px-3 py-2 text-[10px] text-[#c9c5d2] transition hover:bg-white/10">Show all</button>
      <button type="button" onclick={() => onSetAllPartsVisible(false)} class="meshspace-inspector-bulk-action min-h-11 rounded-lg border border-white/10 px-3 py-2 text-[10px] text-[#c9c5d2] transition hover:bg-white/10">Hide all</button>
    </div>
    {#if modelParts.length > 6}
      <input
        type="search"
        value={partSearch}
        oninput={(event) => onPartSearchChange(event.currentTarget.value)}
        placeholder="Find a mesh…"
        aria-label="Search model meshes"
        class="meshspace-inspector-search mt-3 min-h-11 w-full rounded-lg border border-white/10 bg-[#101114] px-3 text-xs text-white"
      />
    {/if}
    <ul class="mt-3 max-h-64 space-y-1 overflow-y-auto">
      {#if filteredParts.length === 0}
        <li class="rounded-lg bg-white/[.035] px-3 py-4 text-xs text-[#aaa6b7]" role="status">
          <p>No meshes match “{partSearch.trim()}”.</p>
          <button type="button" class="mt-2 min-h-11 font-semibold text-[#cfc4ff] underline underline-offset-4" onclick={() => onPartSearchChange('')}>Clear search</button>
        </li>
      {:else}
        {#each filteredParts as part (part.id)}
          <li>
            <button
              type="button"
              onclick={() => onTogglePart(part.id)}
              aria-pressed={part.visible}
              class="flex min-h-11 w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition hover:bg-white/[.06]"
            >
              <span class="grid size-6 shrink-0 place-items-center rounded-md bg-white/[.05] text-[#a99bdf]">◇</span>
              <span class="meshspace-inspector-part-name min-w-0 flex-1 truncate text-[#d9d6e0]">{part.name}</span>
              <span class="text-[9px] uppercase tracking-[.08em] text-[#aaa6b7]">{part.visible ? 'Visible' : 'Hidden'}</span>
              <span class="text-[#aaa6b7]">{part.visible ? '◉' : '○'}</span>
            </button>
          </li>
        {/each}
      {/if}
    </ul>
    <p class="mt-2 text-[9px] leading-4 text-[#aaa6b7]">Visibility applies to mesh objects. This is a mesh list, not a full CAD assembly constraint tree.</p>
  </section>
{/if}
