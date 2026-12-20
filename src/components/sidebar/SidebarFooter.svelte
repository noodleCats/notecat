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
  <div class="drawer" class:open inert={!open}>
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
      <span class="chevron flex" class:open><ChevronUp size={16} /></span>
    </Button>
    {#if trashedNotes.length > 0}
      <!-- Stays mounted and fades with the drawer rather than popping in -->
      <div class="empty-trash ml-auto" class:open inert={!open}>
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

<style>
  .drawer {
    display: grid;
    grid-template-rows: 0fr;
    border-top: 1px solid transparent;
    transition:
      grid-template-rows var(--default-transition-duration),
      border-color var(--default-transition-duration);

    &.open {
      grid-template-rows: 1fr;
      border-color: var(--color-border);
    }
  }

  .chevron {
    transition: rotate var(--default-transition-duration);

    &.open {
      rotate: 180deg;
    }
  }

  .empty-trash {
    opacity: 0;
    transition: opacity var(--default-transition-duration);

    &.open {
      opacity: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .drawer,
    .chevron,
    .empty-trash {
      transition: none;
    }
  }
</style>
