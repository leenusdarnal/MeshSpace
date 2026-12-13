<script lang="ts">
  import type { Snippet } from 'svelte';

  type FullscreenMode = 'native' | 'expanded' | null;

  let {
    viewport = $bindable(),
    isDragging,
    fullscreenMode,
    onDragOver,
    onDragLeave,
    onDrop,
    children
  }: {
    viewport?: HTMLDivElement;
    isDragging: boolean;
    fullscreenMode: FullscreenMode;
    onDragOver: (event: DragEvent) => void;
    onDragLeave: () => void;
    onDrop: (event: DragEvent) => void;
    children: Snippet;
  } = $props();
</script>

<div
  role="region"
  aria-label="3D model viewport and drop target"
  bind:this={viewport}
  class:dragging={isDragging}
  class:expanded={fullscreenMode === 'expanded'}
  ondragover={onDragOver}
  ondragleave={onDragLeave}
  ondrop={onDrop}
  class="meshspace-canvas viewer relative h-[52vh] min-h-[340px] max-h-[680px] sm:h-[62vh]"
>
  {@render children()}
</div>

<style>
  .viewer :global(canvas) {
    display: block;
    width: 100%;
    max-width: 100%;
    height: 100%;
    touch-action: none;
  }

  .viewer:fullscreen,
  .viewer.expanded {
    position: fixed;
    inset: 0;
    z-index: 1000;
    width: 100vw;
    height: 100vh;
    height: 100dvh;
    min-height: 100vh;
    min-height: 100dvh;
    max-height: none;
    margin: 0;
    border: 0;
    border-radius: 0;
    background: #17181d;
  }

  .viewer:fullscreen::backdrop {
    background: #101114;
  }

  .viewer.dragging {
    outline: 2px solid #b6a4ff;
    outline-offset: -5px;
  }

  .viewer :global(input[type='range']) {
    cursor: pointer;
    accent-color: #8abfff;
  }

  .viewer :global(button:disabled) {
    opacity: 0.45;
    cursor: not-allowed;
  }
</style>
