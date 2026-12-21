<script lang="ts">
  import ChevronUp from "@lucide/svelte/icons/chevron-up";
  import Trash from "@lucide/svelte/icons/trash";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { requestEmptyTrash } from "@/app/commands";
  import { sidebarState, toggleTrashOpen } from "@/app/state/sidebar.svelte";
  import Button from "@/components/ui/Button.svelte";
  import TrashList from "@/components/sidebar/TrashList.svelte";

  const open = $derived(sidebarState.trashOpen);
  const trashedNotes = $derived(notekeeper.trash);

  let toggleButton: Button;
</script>

<!--
  The drawer opens upward from the footer. The note list above stays
  top-anchored, so opening it only shrinks the list's visible area and
  never moves a note.
-->
<div id="sidebar-footer">
  <div
    class={[
      "grid border-t transition-[grid-template-rows,border-color] motion-reduce:transition-none",
      open
        ? "grid-rows-[1fr] border-border"
        : "grid-rows-[0fr] border-transparent",
    ]}
    inert={!open}
  >
    <div class="min-h-0 overflow-hidden">
      <TrashList notes={trashedNotes} onemptied={() => toggleButton.focus()} />
    </div>
  </div>

  <!-- The toggle keeps its size, so opening never shifts the row -->
  <div class="flex items-center px-3 py-2">
    <Button
      bind:this={toggleButton}
      variant="ghost"
      size="sm"
      class="text-text-secondary hover:text-text"
      aria-expanded={open}
      aria-controls="trash-drawer"
      onclick={toggleTrashOpen}
    >
      <Trash size={16} />
      <span>Trash</span>
      {#if trashedNotes.length > 0}
        <span class="text-text-tertiary">{trashedNotes.length}</span>
      {/if}
      <span
        class={[
          "flex transition-[rotate] motion-reduce:transition-none",
          open && "rotate-180",
        ]}><ChevronUp size={16} /></span
      >
    </Button>
    {#if trashedNotes.length > 0}
      <!-- Stays mounted and fades with the drawer rather than popping in -->
      <div
        class={[
          "ml-auto transition-opacity motion-reduce:transition-none",
          open ? "opacity-100" : "opacity-0",
        ]}
        inert={!open}
      >
        <Button
          variant="ghost"
          size="sm"
          class="text-text-danger"
          onclick={requestEmptyTrash}
        >
          Empty trash
        </Button>
      </div>
    {/if}
  </div>
</div>
