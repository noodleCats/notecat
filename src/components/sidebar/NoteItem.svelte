<script lang="ts">
  import X from "@lucide/svelte/icons/x";
  import Trash from "@lucide/svelte/icons/trash";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { openNote, trashNote } from "@/app/commands";
  import { formatPreview } from "@/lib/formatting";
  import type { SearchMatch } from "@/lib/search";
  import type { Note } from "@/shared/note";
  import SidebarRow from "@/components/sidebar/SidebarRow.svelte";
  import SidebarRowAction from "@/components/sidebar/SidebarRowAction.svelte";

  interface Props {
    note: Note;
    isActive: boolean;
    /** Whether this row is the note list's single Tab stop */
    tabbable: boolean;
    /** Set while searching, to show where the note matched */
    match?: SearchMatch;
  }

  let { note, isActive, tabbable, match }: Props = $props();

  const preview = $derived(match?.snippet?.text ?? formatPreview(note.content));

  async function onclick() {
    await openNote(note);
  }

  async function onCloseClick(event: MouseEvent) {
    event.stopPropagation();
    await notekeeper.closeActiveNote();
  }

  async function onTrashClick(event: MouseEvent | KeyboardEvent) {
    event.stopPropagation();
    await trashNote(note);
  }
</script>

<SidebarRow
  class="cursor-pointer"
  title={note.title}
  titleRanges={match?.titleRanges}
  {preview}
  previewRanges={match?.snippet?.ranges}
  timestamp={note.updatedAt}
  timestampLabel="Edited"
  active={isActive}
  {onclick}
  onkeydown={(e) => {
    if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement))
      onclick();
    if (e.key === "Delete") onTrashClick(e);
  }}
  role="button"
  tabindex={tabbable ? 0 : -1}
  aria-current={isActive ? "true" : undefined}
  data-note-id={note.id}
>
  {#snippet actions()}
    {#if isActive}
      <SidebarRowAction label="Close note" onclick={onCloseClick}>
        <X size={16} />
      </SidebarRowAction>
    {:else}
      <SidebarRowAction label="Move to trash" onclick={onTrashClick}>
        <Trash size={16} />
      </SidebarRowAction>
    {/if}
  {/snippet}
</SidebarRow>
