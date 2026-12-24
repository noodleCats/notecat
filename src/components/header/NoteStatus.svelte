<script lang="ts">
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { editorState } from "@/app/state/editor.svelte";
  import { getCharacterCount, getWordCount, getByteSize } from "@/lib/stats";
  import { formatCount, formatByteSize } from "@/lib/formatting";
  import NoteInfo from "./NoteInfo.svelte";
  import SaveStatus from "./SaveStatus.svelte";

  const activeNote = $derived(notekeeper.activeNote);
  const hasNotes = $derived(notekeeper.allNotes.length > 0);

  const content = $derived.by(() => {
    if (activeNote === null) return "";
    const { start, end } = editorState.selection;
    return editorState.textareaFocused && start !== end
      ? activeNote.content.slice(start, end)
      : activeNote.content;
  });

  const counts = $derived([
    formatCount(getWordCount(content), "word"),
    formatCount(getCharacterCount(content), "character"),
    ...(editorState.byteSizeShown
      ? [formatByteSize(getByteSize(content))]
      : []),
  ]);
</script>

<div
  class="flex min-w-0 items-center gap-4 text-sm text-text-secondary tabular-nums max-sm:gap-2"
>
  {#if activeNote !== null}
    <SaveStatus />
    <!-- Phones only have room for them in the note info -->
    <p class="truncate max-sm:hidden">{counts.join(" · ")}</p>
    <NoteInfo note={activeNote} {counts} />
  {:else if hasNotes}
    <p class="truncate text-sm text-text-tertiary tabular-nums">
      {formatCount(notekeeper.notes.length, "note")}
      {#if notekeeper.trash.length > 0}
        ({notekeeper.trash.length} trashed)
      {/if}
      {#if editorState.byteSizeShown}
        <span class="max-sm:hidden">
          · {formatByteSize(notekeeper.byteSize)} total
        </span>
      {/if}
    </p>
  {/if}
</div>
