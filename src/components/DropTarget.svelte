<script lang="ts">
  import { prefersReducedMotion } from "svelte/motion";
  import { fade } from "svelte/transition";
  import { importDroppedFiles } from "@/app/commands/import";
  import { dialogState } from "@/app/state/dialog.svelte";
  import { menuState } from "@/app/state/menu.svelte";
  import Icon from "@/components/ui/Icon.svelte";
  import pawPrints from "@/assets/paw-prints.svg?raw";

  const duration = () => (prefersReducedMotion.current ? 0 : 120);

  let dragging = $state(false);
  let lastEntered: EventTarget | null = null;

  // Text can be dragged around too, which the browser handles by itself
  function hasFiles(event: DragEvent): boolean {
    return event.dataTransfer?.types.includes("Files") ?? false;
  }

  function acceptFiles(event: DragEvent) {
    if (!event.dataTransfer || !hasFiles(event)) return;

    // Always call preventDefault, even when a dialog is blocking drops. Otherwise,
    // the browser would navigate away from the app to open the dropped file
    event.preventDefault();

    event.dataTransfer.dropEffect = dialogState.open ? "none" : "copy";
    dragging = !dialogState.open;
  }

  function ondragenter(event: DragEvent) {
    lastEntered = event.target;
    acceptFiles(event);
  }

  // dragleave also fires when moving between elements, but only after dragenter
  // has fired on the new one. If the element being left is still the last one
  // entered, the drag has left the window
  function ondragleave(event: DragEvent) {
    if (event.target === lastEntered) dragging = false;
  }

  function ondrop(event: DragEvent) {
    dragging = false;
    if (!event.dataTransfer || !hasFiles(event)) return;

    event.preventDefault();
    if (dialogState.open) return;

    menuState.open = null;
    void importDroppedFiles([...event.dataTransfer.files]);
  }
</script>

<svelte:window {ondragenter} ondragover={acceptFiles} {ondragleave} {ondrop} />

{#if dragging}
  <!-- The pointer doesn't send events during a drag, so if this receives 
  pointermove, the drag ended without the page being told -->
  <div
    class="fixed inset-0 z-20 bg-base/95 p-3 backdrop-blur-xs"
    aria-hidden="true"
    onpointermove={() => (dragging = false)}
    transition:fade={{ duration: duration() }}
  >
    <div
      class="flex h-full flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed border-default text-center"
    >
      <span class="text-tertiary"><Icon icon={pawPrints} --size="5rem" /></span>
      <div>
        <p class="text-xl font-semibold text-primary">Drop to import</p>
        <p class="mt-1 text-secondary">.txt, .md or .zip files</p>
      </div>
    </div>
  </div>
{/if}
