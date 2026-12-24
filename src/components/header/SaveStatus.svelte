<script lang="ts">
  import Check from "@lucide/svelte/icons/check";
  import Refresh from "@lucide/svelte/icons/refresh-ccw";
  import TriangleAlert from "@lucide/svelte/icons/triangle-alert";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { updateState } from "@/app/state/update.svelte";

  type Status = "saved" | "unsaved" | "failing";

  const status = $derived.by<Status>(() => {
    if (!notekeeper.unsavedEditsPresent) return "saved";
    if (!notekeeper.failingToSave) return "unsaved";
    return "failing";
  });
  const edited = $derived(status !== "saved");

  const SAVED_LINGER_MS = 1_000;

  // Only show the label after a save
  let showSaved = $state(false);
  let wasEdited = false;
  $effect(() => {
    if (edited) {
      wasEdited = true;
      showSaved = false;
      return;
    }
    if (!wasEdited) return;
    wasEdited = false;
    showSaved = true;
    const timer = setTimeout(() => (showSaved = false), SAVED_LINGER_MS);
    return () => clearTimeout(timer);
  });
  const labelVisible = $derived(edited || showSaved);
</script>

<!-- Kept mounted so screen readers announce the failure when it appears -->
<span role="status" class="sr-only">
  {status === "failing" ? "Couldn't save" : ""}
</span>

{#if status === "failing"}
  <!-- Unlike "Saved", this stays until a save succeeds, so it can be
       hovered for the explanation -->
  <div
    class="flex shrink-0 items-center gap-1.5 text-text-danger select-none max-[23rem]:text-xs"
    title="Your latest edits aren't stored yet. Notecat keeps retrying; storage may be full."
    aria-hidden="true"
  >
    <span class="whitespace-nowrap">Couldn't save</span>
    <!-- The smallest phones only have room for the words -->
    <TriangleAlert size={16} class="max-[23rem]:hidden" />
  </div>
{:else}
  <!-- Purely a visual cue, as the label is too fleeting to interact with. The
       smallest phones don't have room for it next to the update button -->
  <div
    class={[
      "pointer-events-none flex shrink-0 items-center gap-1.5 select-none",
      updateState.apply && "max-[23rem]:hidden",
    ]}
    aria-hidden="true"
  >
    <span
      class={[
        "whitespace-nowrap text-text-tertiary max-sm:hidden",
        labelVisible
          ? "opacity-100"
          : "opacity-0 transition-opacity duration-500",
      ]}
    >
      {edited ? "Saving…" : "Saved"}
    </span>
    <span class="text-icon">
      {#if edited}
        <Refresh size={16} />
      {:else}
        <Check size={16} />
      {/if}
    </span>
  </div>
{/if}
