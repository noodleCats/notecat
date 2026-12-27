<script lang="ts">
  import CircleArrowUp from "@lucide/svelte/icons/circle-arrow-up";
  import { prefersReducedMotion } from "svelte/motion";
  import { fade } from "svelte/transition";
  import { saveAndUpdate } from "@/app/commands/edits";
  import { isDockHidden } from "@/app/state/dock.svelte";
</script>

<!-- Can appear at any time, so it's kept out of the dock's layout to not move
the other buttons. The grid column makes its position relative to the dock's bar.
On phones, there's only room above it, where open panels cover the button -->
<button
  type="button"
  class={[
    "absolute bottom-full left-1/2 -z-1 col-start-1 col-end-2 mb-2 flex h-10 w-max -translate-x-1/2 cursor-pointer items-center gap-1.5 rounded-xl border border-default bg-surface px-2.5 text-sm text-primary shadow-md transition-colors hover:bg-surface-hover",
    "sm:inset-y-0 sm:left-full sm:my-auto sm:ml-2 sm:translate-x-0",
    !isDockHidden() && "pointer-events-auto",
  ]}
  title="Reload to get the latest version"
  onclick={saveAndUpdate}
  in:fade={{ duration: prefersReducedMotion.current ? 0 : 150 }}
>
  <CircleArrowUp size={16} />
  <!-- Between phones and desktops, the label may not fit next to the dock -->
  <span class="sm:max-md:sr-only">Update</span>
</button>
