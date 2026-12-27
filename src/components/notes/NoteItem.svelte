<script lang="ts">
  import Pin from "@lucide/svelte/icons/pin";
  import PinOff from "@lucide/svelte/icons/pin-off";
  import X from "@lucide/svelte/icons/x";
  import Trash from "@lucide/svelte/icons/trash";
  import { closeActiveNote, openNote, togglePin } from "@/app/commands/notes";
  import { trashNote } from "@/app/commands/trash";
  import { formatPreview } from "@/lib/formatting";
  import type { SearchMatch } from "@/lib/search";
  import { isPinned, type Note } from "@/shared/note";
  import NoteRow from "@/components/notes/NoteRow.svelte";
  import NoteRowAction from "@/components/notes/NoteRowAction.svelte";

  interface Props {
    note: Note;
    isActive: boolean;
    /** Whether this row is the note list's single Tab stop */
    tabbable: boolean;
    /** Set while searching, to show where the note matched */
    match?: SearchMatch;
    /** Whether dropping the note now would pin it. Only set while dragging */
    dropsPinned?: boolean;
  }

  let { note, isActive, tabbable, match, dropsPinned }: Props = $props();

  const pinned = $derived(isPinned(note));
  const preview = $derived(match?.snippet?.text ?? formatPreview(note.content));

  async function onclick() {
    await openNote(note, match);
  }

  async function onPinClick(event: MouseEvent) {
    event.stopPropagation();
    await togglePin(note);
  }

  async function onCloseClick(event: MouseEvent) {
    event.stopPropagation();
    await closeActiveNote();
  }

  async function onTrashClick(event: MouseEvent) {
    event.stopPropagation();
    await trashNote(note);
  }
</script>

<NoteRow
  class="cursor-pointer select-none"
  title={note.title}
  titleRanges={match?.titleRanges}
  {preview}
  previewRanges={match?.snippet?.ranges}
  timestamp={note.updatedAt}
  timestampLabel="Edited"
  active={isActive}
  pinned={pinned && match !== undefined}
  held={dropsPinned !== undefined}
  {onclick}
  onkeydown={(e) => {
    if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement))
      onclick();
  }}
  role="button"
  tabindex={tabbable ? 0 : -1}
  aria-current={isActive ? "true" : undefined}
  data-note-id={note.id}
>
  {#snippet heldIcon()}
    {#if dropsPinned !== pinned}
      <!-- The margins line up the icon and title with the "Pinned" heading -->
      <span
        class="-mr-1 -ml-0.5 flex shrink-0 text-primary"
        role="img"
        aria-label={dropsPinned ? "Pin" : "Unpin"}
      >
        {#if dropsPinned}
          <Pin size={16} />
        {:else}
          <PinOff size={16} />
        {/if}
      </span>
    {/if}
  {/snippet}
  {#snippet actions()}
    <NoteRowAction
      label={pinned ? "Unpin note" : "Pin note"}
      onclick={onPinClick}
    >
      {#if pinned}
        <PinOff size={16} />
      {:else}
        <Pin size={16} />
      {/if}
    </NoteRowAction>
    {#if isActive}
      <NoteRowAction label="Close note" onclick={onCloseClick}>
        <X size={16} />
      </NoteRowAction>
    {:else}
      <NoteRowAction label="Move to trash" onclick={onTrashClick}>
        <Trash size={16} />
      </NoteRowAction>
    {/if}
  {/snippet}
</NoteRow>
