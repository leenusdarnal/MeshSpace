<script lang="ts">
  import { modelSources } from '../models/model-sources';

  const categories = ['All categories', ...new Set(modelSources.map((source) => source.category))];

  let expanded = $state(false);
  let search = $state('');
  let category = $state('All categories');

  let filteredSources = $derived(
    modelSources.filter((source) => {
      const matchesCategory = category === 'All categories' || source.category === category;
      const term = search.trim().toLowerCase();
      const matchesSearch =
        term.length === 0 ||
        `${source.name} ${source.description} ${source.formats} ${source.access} ${source.category}`
          .toLowerCase()
          .includes(term);

      return matchesCategory && matchesSearch;
    })
  );
</script>

<section
  class="mt-4 rounded-[20px] border border-white/[0.08] bg-[#17181d] p-4 sm:p-5"
  aria-labelledby="model-source-browser-heading"
>
  <div class="flex flex-wrap items-center justify-between gap-3">
    <div class="min-w-0">
      <p class="text-[10px] font-semibold uppercase tracking-[.18em] text-[#a99bdf]">Additional resources</p>
      <h2 id="model-source-browser-heading" class="mt-1 text-base font-semibold tracking-[-.03em] text-[#f0edf7]">
        Model source directory
      </h2>
      <p class="mt-1 text-[10px] leading-4 text-[#aaa6b7]">
        Optional third-party catalogues. Their licences and downloads are managed by each provider.
      </p>
    </div>
    <button
      type="button"
      aria-expanded={expanded}
      aria-controls="model-source-browser-content"
      onclick={() => (expanded = !expanded)}
      class="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-white/10 px-3 text-[11px] font-semibold text-[#d7d2e4] transition hover:border-[#c0b1ff66] hover:bg-white/[.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c0b1ff]"
    >
      {expanded ? 'Hide sources' : `Browse ${modelSources.length} sources`}
      <svg viewBox="0 0 20 20" class="size-3.5 transition-transform" class:rotate-180={expanded} fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
        <path d="m4 7 6 6 6-6" />
      </svg>
    </button>
  </div>

  <div id="model-source-browser-content" hidden={!expanded}>
    {#if expanded}
      <div class="mt-4 border-t border-white/[.07] pt-4">
      <div class="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(180px,0.65fr)]">
        <label class="block">
          <span class="sr-only">Search model sources</span>
          <input
            bind:value={search}
            type="search"
            placeholder="Search models, sources or formats…"
            class="min-h-10 w-full rounded-xl border border-white/10 bg-[#101114] px-3 text-xs text-white placeholder:text-[#777382] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c0b1ff]"
          />
        </label>
        <label class="block">
          <span class="sr-only">Filter model sources by category</span>
          <select
            bind:value={category}
            class="min-h-10 w-full rounded-xl border border-white/10 bg-[#101114] px-3 text-xs text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c0b1ff]"
          >
            {#each categories as item}
              <option value={item}>{item}</option>
            {/each}
          </select>
        </label>
      </div>

      {#if filteredSources.length === 0}
        <p class="mt-3 rounded-xl bg-white/[.035] p-3 text-xs text-[#aaa6b7]" role="status">
          No sources match this search. Try another term or category.
        </p>
      {:else}
        <div class="mb-3 mt-3 text-[10px] text-[#8e8999]" aria-live="polite">
          Showing {filteredSources.length} of {modelSources.length} sources
        </div>
        <ul class="grid gap-2 sm:grid-cols-2">
          {#each filteredSources as source (source.name)}
            <li class="flex min-w-0 flex-col rounded-xl border border-white/[.07] bg-white/[.025] p-3">
              <div class="min-w-0">
                <h3 class="text-xs font-semibold text-[#eeeaf8]">{source.name}</h3>
                <p class="mt-1 text-[9px] uppercase tracking-[.09em] text-[#a99bdf]">
                  {source.category}
                </p>
              </div>
              <p class="mt-2 text-[10px] leading-4 text-[#aaa6b7]">{source.description}</p>
              <p class="mt-2 text-[9px] leading-4 text-[#d1ccdc]">
                <span class="font-semibold text-[#aaa6b7]">Formats:</span> {source.formats}
              </p>
              <p class="mt-1 text-[9px] leading-4 text-[#8e8999]">{source.access}</p>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                class="mt-3 inline-flex min-h-9 items-center justify-center self-start rounded-lg border border-[#b6a4ff55] bg-[#b6a4ff0d] px-3 text-[10px] font-semibold text-[#d2c8ff] transition hover:border-[#b6a4ff99] hover:bg-[#b6a4ff1b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c0b1ff]"
              >
                View models &amp; download ↗
              </a>
            </li>
          {/each}
        </ul>
      {/if}

      <p class="mt-3 text-[9px] leading-4 text-[#777382]">
        Personal use is not a licence waiver. Follow each creator's terms, attribution requirements and
        download conditions. MeshSpace does not mirror these third-party files.
      </p>
      </div>
    {/if}
  </div>
</section>