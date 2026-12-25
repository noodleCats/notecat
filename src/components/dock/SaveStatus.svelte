<script lang="ts">
  import TriangleAlert from "@lucide/svelte/icons/triangle-alert";
  import { notekeeper } from "@/app/notekeeper.svelte";

  const failing = $derived(
    notekeeper.unsavedEditsPresent && notekeeper.failingToSave,
  );
</script>

<!-- Kept mounted so screen readers announce the failure when it appears -->
<span role="status" class="sr-only">
  {failing ? "Couldn't save" : ""}
</span>

{#if failing}
  <!-- Stays until a save succeeds, so it can be hovered for the explanation -->
  <div
    class="flex shrink-0 items-center gap-1.5 px-2 text-danger select-none"
    title="Your latest edits aren't stored yet. Storage may be full."
    aria-hidden="true"
  >
    <TriangleAlert size={16} />
    <span class="whitespace-nowrap max-sm:hidden">Couldn't save</span>
  </div>
{/if}
