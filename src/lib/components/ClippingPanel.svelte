<script lang="ts">
  import type { MeasurementUnit } from '../models/measurement';

  type SectionAxis = 'x' | 'y' | 'z';

  let {
    sectionAxis,
    sectionMin,
    sectionMax,
    sectionOffset,
    measurementUnit,
    onAxisChange,
    onOffsetChange,
    onClose
  }: {
    sectionAxis: SectionAxis;
    sectionMin: number;
    sectionMax: number;
    sectionOffset: number;
    measurementUnit: MeasurementUnit;
    onAxisChange: (axis: SectionAxis) => void;
    onOffsetChange: (offset: number) => void;
    onClose: () => void;
  } = $props();
</script>

<div class="clipping-panel absolute bottom-16 left-3 z-20 w-[min(280px,calc(100%-24px))] rounded-xl border border-white/10 bg-[#101114ed] p-3 shadow-xl backdrop-blur-md">
  <div class="flex items-center justify-between gap-2">
    <p class="text-[9px] font-semibold uppercase tracking-[.15em] text-[#8abfff]">Clip plane</p>
    <button
      onclick={onClose}
      aria-label="Close clip plane"
      class="rounded-md px-2 py-1 text-xs text-[#aaa6b7] hover:bg-white/10"
    >
      ✕
    </button>
  </div>
  <div class="mt-2 flex items-center justify-between gap-2">
    <label for="section-axis" class="text-[10px] text-[#aaa6b7]">Axis</label>
    <select
      id="section-axis"
      value={sectionAxis}
      onchange={(event) => onAxisChange(event.currentTarget.value as SectionAxis)}
      class="min-h-8 rounded-lg border border-white/10 bg-[#25252d] px-2 text-[10px] text-white"
    >
      <option value="x">X axis</option>
      <option value="y">Y axis</option>
      <option value="z">Z axis</option>
    </select>
  </div>
  <input
    aria-label="Clip plane offset"
    class="mt-3 w-full accent-[#8abfff]"
    type="range"
    min={sectionMin}
    max={sectionMax}
    step={(sectionMax - sectionMin) / 200}
    value={sectionOffset}
    oninput={(event) => onOffsetChange(Number(event.currentTarget.value))}
  />
  <div class="mt-1 flex justify-between text-[9px] tabular-nums text-[#aaa6b7]">
    <span>{sectionMin.toFixed(1)}</span>
    <strong class="text-[#e3e0e8]">
      {sectionOffset.toFixed(2)} {measurementUnit === 'source' ? 'source units' : 'mm model units'}
    </strong>
    <span>{sectionMax.toFixed(1)}</span>
  </div>
  <p class="mt-2 text-[9px] leading-4 text-[#aaa6b7]">
    Hides geometry on the negative side of the plane. This preview does not generate a solid cut cap.
  </p>
  <button
    onclick={() => onOffsetChange(0)}
    class="mt-2 rounded-lg border border-white/10 px-2 py-1.5 text-[10px] text-[#c9c5d2] hover:bg-white/10"
  >
    Centre plane
  </button>
</div>

<style>
  @media (max-width: 639px) {
    :global(.viewer-tool-sheet-content) > .clipping-panel {
      position: static;
      inset: auto;
      width: 100%;
      max-width: none;
      flex: none;
      border-radius: 14px;
    }

    .clipping-panel button,
    .clipping-panel select,
    .clipping-panel input[type='range'] {
      min-height: 44px;
    }
  }
</style>
