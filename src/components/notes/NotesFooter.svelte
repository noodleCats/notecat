<script lang="ts">
  import type { Snippet } from "svelte";
  import ChevronUp from "@lucide/svelte/icons/chevron-up";
  import Trash from "@lucide/svelte/icons/trash";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { requestEmptyTrash } from "@/app/commands/trash";
  import { notesPanelState, toggleTrashOpen } from "@/app/state/panel.svelte";
  import Button from "@/components/ui/Button.svelte";
  import TrashList from "@/components/notes/TrashList.svelte";

  interface Props {
    /** Shares the row with the trash toggle */
    children: Snippet;
  }

  let { children }: Props = $props();

  const open = $derived(notesPanelState.trashOpen);
  const trashedNotes = $derived(notekeeper.trash);

  let toggleButton: Button;
</script>

<!--
  The drawer opens upward from the footer. The note list above stays
  top-anchored, so opening it only shrinks the list's visible area and
  never moves a note.
-->
<div id="notes-footer">
  <div
    class={[
      "grid border-t transition-[grid-template-rows,border-color]",
      open
        ? "grid-rows-[1fr] border-default"
        : "grid-rows-[0fr] border-transparent",
    ]}
    inert={!open}
  >
    <div class="min-h-0 overflow-hidden">
      <TrashList notes={trashedNotes} onemptied={() => toggleButton.focus()} />
      {#if trashedNotes.length > 0}
        <div class="flex justify-end px-2.5 pb-1.5">
          <Button
            variant="ghost"
            size="sm"
            class="text-danger"
            onclick={requestEmptyTrash}
          >
            Empty trash
          </Button>
        </div>
      {/if}
    </div>
  </div>

  <!-- The toggle keeps its size, so opening never shifts the row. The corners
       follow the panel's, less its border and the padding here -->
  <div
    class="flex gap-1 border-t border-default p-1.5 *:rounded-[calc(var(--radius-2xl)-1px-0.375rem)]"
  >
    {@render children()}
    <Button
      bind:this={toggleButton}
      variant="ghost"
      size="sm"
      class="text-secondary hover:text-primary"
      aria-expanded={open}
      aria-controls="trash-drawer"
      onclick={toggleTrashOpen}
    >
      <Trash size={16} />
      <span>Trash</span>
      {#if trashedNotes.length > 0}
        <span class="text-tertiary">{trashedNotes.length}</span>
      {/if}
      <span class={["flex transition-[rotate]", open && "rotate-180"]}
        ><ChevronUp size={16} /></span
      >
    </Button>
  </div>
</div>
