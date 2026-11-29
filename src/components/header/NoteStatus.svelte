<script lang="ts">
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { editorState } from "@/app/state/editor.svelte";
  import { getCharacterCount, getWordCount, getByteSize } from "@/lib/stats";
  import { formatCount, formatByteSize } from "@/lib/formatting";
  import SaveStatus from "./SaveStatus.svelte";

  const activeNote = $derived(notekeeper.activeNote);
  const hasNotes = $derived(notekeeper.allNotes.length > 0);

  // Counts the selection while there is one, otherwise the whole note
  const content = $derived.by(() => {
    if (activeNote === null) return "";
    const { start, end } = editorState.selection;
    return editorState.textareaFocused && start !== end
      ? activeNote.content.slice(start, end)
      : activeNote.content;
  });

  const words = $derived(formatCount(getWordCount(content), "word"));
  const characters = $derived(
    formatCount(getCharacterCount(content), "character"),
  );
  const bytes = $derived(formatByteSize(getByteSize(content)));
</script>

<div class="flex items-center gap-4 text-sm text-text-secondary tabular-nums">
  {#if activeNote !== null}
    <SaveStatus />
    <span class="whitespace-nowrap">
      {`${words} · ${characters} · ${bytes}`}
    </span>
  {:else if hasNotes}
    <p class="text-sm text-text-tertiary tabular-nums">
      {formatCount(notekeeper.notes.length, "note")}
      {#if notekeeper.trash.length > 0}
        ({notekeeper.trash.length} trashed)
      {/if}
      · {formatByteSize(notekeeper.byteSize)} total
    </p>
  {/if}
</div>
