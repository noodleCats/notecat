<script lang="ts">
  import {
    MIN_SIDEBAR_WIDTH,
    clampSidebarWidth,
    maxSidebarWidth,
    setSidebarWidth,
  } from "@/app/state/sidebar.svelte";

  interface Props {
    /** The width the sidebar is showing at */
    width: number;
    /** The width mid-drag, null otherwise. Saved only on release */
    dragWidth: number | null;
    hidden: boolean;
  }

  let { width, dragWidth = $bindable(), hidden }: Props = $props();

  const KEYBOARD_STEP = 16;

  let dragStart: { x: number; width: number } | null = null;

  function onpointerdown(event: PointerEvent & { currentTarget: HTMLElement }) {
    if (event.button !== 0) return;
    event.preventDefault();
    // Keeps the pointer events coming here when it leaves the thin handle
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart = { x: event.clientX, width };
  }

  function onpointermove(event: PointerEvent) {
    if (dragStart === null) return;
    dragWidth = clampSidebarWidth(
      dragStart.width + event.clientX - dragStart.x,
    );
  }

  // Fires after pointerup and pointercancel
  function onlostpointercapture() {
    if (dragWidth !== null) setSidebarWidth(dragWidth);
    dragWidth = null;
    dragStart = null;
  }

  function onkeydown(event: KeyboardEvent) {
    const target = {
      ArrowLeft: width - KEYBOARD_STEP,
      ArrowRight: width + KEYBOARD_STEP,
      Home: MIN_SIDEBAR_WIDTH,
      End: maxSidebarWidth(),
    }[event.key];

    if (target === undefined) return;
    event.preventDefault();
    setSidebarWidth(clampSidebarWidth(target));
  }
</script>

<!-- A focusable separator is interactive -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
  class="relative -mx-1.5 w-3 shrink-0 cursor-col-resize touch-none select-none"
  class:hidden
  id="resizer"
  role="separator"
  aria-label="Resize sidebar"
  aria-controls="sidebar"
  aria-orientation="vertical"
  aria-valuenow={Math.round(width)}
  aria-valuemin={MIN_SIDEBAR_WIDTH}
  aria-valuemax={Math.round(maxSidebarWidth())}
  tabindex="0"
  {onpointerdown}
  {onpointermove}
  {onlostpointercapture}
  {onkeydown}
></div>
