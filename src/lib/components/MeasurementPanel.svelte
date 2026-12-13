<script lang="ts">
  import type { MeasurementUnit } from '../models/measurement';

  type MeasurementType = 'distance' | 'angle';

  let {
    measureMode,
    measurementResult,
    measurementType,
    measurementUnit,
    measurePrompt,
    onMeasurementTypeChange,
    onMeasurementUnitChange,
    onClear,
    onToggleMode
  }: {
    measureMode: boolean;
    measurementResult: string | null;
    measurementType: MeasurementType;
    measurementUnit: MeasurementUnit;
    measurePrompt: string;
    onMeasurementTypeChange: (type: MeasurementType) => void;
    onMeasurementUnitChange: (unit: MeasurementUnit) => void;
    onClear: () => void;
    onToggleMode: () => void;
  } = $props();
</script>

<div class="measurement-panel absolute left-3 top-[100px] z-20 max-w-[min(320px,calc(100%-24px))] rounded-xl border border-white/10 bg-[#101114e8] p-3 shadow-xl backdrop-blur-md">
  <p class="text-[9px] font-semibold uppercase tracking-[.15em] text-[#a9c7ff]">Surface measurement</p>
  <div class="mt-2 flex items-center gap-2">
    <label for="measure-type" class="text-[10px] text-[#aaa6b7]">Tool</label>
    <select
      id="measure-type"
      value={measurementType}
      onchange={(event) => onMeasurementTypeChange(event.currentTarget.value as MeasurementType)}
      class="min-h-8 rounded-lg border border-white/10 bg-[#25252d] px-2 text-[10px] text-white"
    >
      <option value="distance">Distance · 2 points</option>
      <option value="angle">Angle · 3 points</option>
    </select>
  </div>
  <p class="mt-2 text-[10px] leading-4 text-[#aaa6b7]">{measurePrompt}</p>
  {#if measurementResult}
    <p class="mt-2 text-xl font-semibold tabular-nums text-white">{measurementResult}</p>
  {/if}
  <div class="mt-2 flex items-center gap-2">
    {#if measurementType === 'distance' && measurementUnit !== 'source'}
      <select
        aria-label="Measurement display unit"
        value={measurementUnit}
        onchange={(event) => onMeasurementUnitChange(event.currentTarget.value as MeasurementUnit)}
        class="min-h-8 rounded-lg border border-white/10 bg-[#25252d] px-2 text-[10px] text-white"
      >
        <option value="mm">mm</option>
        <option value="cm">cm</option>
        <option value="in">in</option>
      </select>
    {:else if measurementType === 'distance'}
      <span class="text-[10px] text-[#aaa6b7]">Source units</span>
    {:else}
      <span class="text-[10px] text-[#aaa6b7]">Degrees</span>
    {/if}
    <button
      onclick={onClear}
      class="rounded-lg border border-white/10 px-2 py-1.5 text-[10px] text-[#c9c5d2] hover:bg-white/10"
    >
      Clear
    </button>
    <button
      onclick={onToggleMode}
      class="rounded-lg border border-white/10 px-2 py-1.5 text-[10px] text-[#c9c5d2] hover:bg-white/10"
    >
      {measureMode ? 'Done' : 'Resume'}
    </button>
  </div>
</div>

<style>
  @media (max-width: 639px) {
    :global(.viewer-tool-sheet-content) > .measurement-panel {
      position: static;
      inset: auto;
      width: 100%;
      max-width: none;
      flex: none;
      border-radius: 14px;
    }

    .measurement-panel button,
    .measurement-panel select {
      min-height: 44px;
    }
  }
</style>
