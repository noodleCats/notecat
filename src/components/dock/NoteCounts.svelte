<script lang="ts">
  import { editorState } from "@/app/state/editor.svelte";
  import { formatByteSize, formatCount } from "@/lib/formatting";
  import { getByteSize, getCharacterCount, getWordCount } from "@/lib/stats";
  import type { Note } from "@/shared/note";

  interface Props {
    note: Note;
  }

  let { note }: Props = $props();

  const content = $derived.by(() => {
    const { start, end } = editorState.selection;
    return editorState.textareaFocused && start !== end
      ? note.content.slice(start, end)
      : note.content;
  });

  const counts = $derived([
    formatCount(getWordCount(content), "word"),
    formatCount(getCharacterCount(content), "character"),
    ...(editorState.byteSizeShown
      ? [formatByteSize(getByteSize(content))]
      : []),
  ]);
</script>

<p
  id="note-counts"
  class="absolute inset-x-3 top-full truncate text-center text-xs/8 text-secondary tabular-nums"
>
  {counts.join(" · ")}
</p>
