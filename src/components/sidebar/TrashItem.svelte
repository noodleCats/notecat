<script lang="ts">
  import Undo2 from "@lucide/svelte/icons/undo-2";
  import Trash from "@lucide/svelte/icons/trash";
  import { requestDeleteNote, restoreNote } from "@/app/commands";
  import type { Note } from "@/shared/note";
  import SidebarRow from "@/components/sidebar/SidebarRow.svelte";

  interface Props {
    note: Note;
    /** Whether this row is the trash list's single Tab stop */
    tabbable: boolean;
    /** ID of the hint that explains the row's keys to screen readers */
    hintId: string;
  }

  let { note, tabbable, hintId }: Props = $props();
</script>

<!-- Keyboard users restore and delete from the row itself (see `TrashList`),
     so the buttons are left out of the Tab order -->
<SidebarRow
  title={note.title}
  timestamp={note.deletedAt ?? note.updatedAt}
  timestampLabel="Trashed"
  dimmed
  role="listitem"
  tabindex={tabbable ? 0 : -1}
  aria-describedby={hintId}
  data-note-id={note.id}
>
  {#snippet actions()}
    <button
      type="button"
      title="Restore note"
      aria-label="Restore note"
      tabindex={-1}
      onclick={() => restoreNote(note)}
    >
      <Undo2 size={16} />
    </button>
    <button
      type="button"
      class="danger"
      title="Delete forever"
      aria-label="Delete forever"
      tabindex={-1}
      onclick={() => requestDeleteNote(note)}
    >
      <Trash size={16} />
    </button>
  {/snippet}
</SidebarRow>
