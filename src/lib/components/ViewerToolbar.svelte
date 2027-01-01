<script lang="ts">
  type FullscreenMode = 'native' | 'expanded' | null;

  let {
    hasCadTools,
    technicalView,
    measureMode,
    sectionEnabled,
    isReady,
    fullscreenMode,
    onToggleTechnicalView,
    onToggleMeasureMode,
    onToggleSection,
    onToggleFullscreen
  }: {
    hasCadTools: boolean;
    technicalView: boolean;
    measureMode: boolean;
    sectionEnabled: boolean;
    isReady: boolean;
    fullscreenMode: FullscreenMode;
    onToggleTechnicalView: () => void;
    onToggleMeasureMode: () => void;
    onToggleSection: (enabled: boolean) => void;
    onToggleFullscreen: () => void;
  } = $props();
</script>

<div role="group" aria-label="Viewer tools" class="meshspace-viewer-tools absolute left-3 top-[76px] z-20 flex flex-wrap gap-1 rounded-xl border border-white/10 bg-[#101114cc] p-1.5 backdrop-blur-md sm:left-auto sm:right-3 sm:top-3 sm:justify-end">
  {#if hasCadTools}
    <button
      onclick={onToggleTechnicalView}
      aria-pressed={technicalView}
      class:cad-active={technicalView}
      class="cad-control"
    >
      {technicalView ? 'CAD on' : 'CAD'}
    </button>
  {/if}
  <button
    onclick={onToggleMeasureMode}
    aria-pressed={measureMode}
    class:cad-active={measureMode}
    class="cad-control"
    disabled={!isReady}
  >
    Measure
  </button>
  <button
    onclick={() => onToggleSection(!sectionEnabled)}
    aria-pressed={sectionEnabled}
    class:cad-active={sectionEnabled}
    class="cad-control"
    disabled={!isReady}
  >
    Clip
  </button>
  <button
    onclick={() => void onToggleFullscreen()}
    aria-label={fullscreenMode ? 'Exit full screen' : 'Enter full screen'}
    aria-pressed={fullscreenMode !== null}
    aria-keyshortcuts="Escape"
    title={fullscreenMode ? 'Exit full screen (Esc)' : 'Expand the 3D viewer to full screen'}
    class:cad-active={fullscreenMode !== null}
    class="cad-control"
    disabled={!isReady}
  >
    {fullscreenMode ? 'Exit full screen' : 'Full screen'}
  </button>
</div>

<style>
  :global(.cad-control) {
    min-height: 44px;
    border-radius: 8px;
    padding: 0.55rem 0.7rem;
    color: #d0ccda;
    font-size: 12px;
    font-weight: 600;
    transition: background 160ms ease, color 160ms ease;
  }

  :global(.cad-control:hover) {
    background: #ffffff16;
    color: #fff;
  }

  :global(.cad-control:focus-visible) {
    outline: 2px solid #c0b1ff;
    outline-offset: 2px;
  }

  :global(.cad-control.cad-active) {
    background: #c0b1ff;
    color: #211d2d;
  }
</style>
