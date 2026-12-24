<script lang="ts">
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { editorState } from "@/app/state/editor.svelte";
  import { getCharacterCount, getWordCount, getByteSize } from "@/lib/stats";
  import { formatCount, formatByteSize } from "@/lib/formatting";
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

  const words = $derived(formatCount(getWordCount(content), "word"));
  const characters = $derived(
    formatCount(getCharacterCount(content), "character"),
  );
  const bytes = $derived(formatByteSize(getByteSize(content)));
</script>

<div
  class="flex min-w-0 items-center gap-4 text-sm text-text-secondary tabular-nums max-sm:gap-2"
>
  {#if activeNote !== null}
    <SaveStatus />
    <span class="truncate">
      {words}<span class="max-sm:hidden"
        >{` · ${characters}`}{editorState.byteSizeShown
          ? ` · ${bytes}`
          : ""}</span
      >
    </span>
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
