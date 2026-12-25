<script lang="ts">
  import Undo2 from "@lucide/svelte/icons/undo-2";
  import Trash from "@lucide/svelte/icons/trash";
  import { requestDeleteNote, restoreNote } from "@/app/commands/trash";
  import { formatPreview } from "@/lib/formatting";
  import type { Note } from "@/shared/note";
  import SidebarRow from "@/components/sidebar/SidebarRow.svelte";
  import SidebarRowAction from "@/components/sidebar/SidebarRowAction.svelte";

  interface Props {
    note: Note;
    /** Whether this row is the trash list's single Tab stop */
    tabbable: boolean;
    /** ID of the hint that explains the row's keys to screen readers */
    hintId: string;
  }

  let { note, tabbable, hintId }: Props = $props();
</script>

<!-- Keyboard users restore and delete from the row itself (see `TrashList`) -->
<SidebarRow
  title={note.title}
  preview={formatPreview(note.content)}
  timestamp={note.deletedAt ?? note.updatedAt}
  timestampLabel="Trashed"
  dimmed
  role="listitem"
  tabindex={tabbable ? 0 : -1}
  aria-describedby={hintId}
  data-note-id={note.id}
>
  {#snippet actions()}
    <SidebarRowAction label="Restore note" onclick={() => restoreNote(note)}>
      <Undo2 size={16} />
    </SidebarRowAction>
    <SidebarRowAction
      label="Delete forever"
      danger
      onclick={() => requestDeleteNote(note)}
    >
      <Trash size={16} />
    </SidebarRowAction>
  {/snippet}
</SidebarRow>
