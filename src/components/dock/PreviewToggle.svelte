<script lang="ts">
  import BookOpen from "@lucide/svelte/icons/book-open";
  import Pencil from "@lucide/svelte/icons/pencil";
  import { toggleMarkdownPreview } from "@/app/commands/view";
  import { shortcuts } from "@/app/shortcuts";
  import { editorState } from "@/app/state/editor.svelte";
  import { formatShortcut, toAriaKeyshortcuts } from "@/lib/keyboard";

  const label = $derived(
    editorState.previewing ? "Edit note" : "Preview Markdown",
  );
</script>

<button
  type="button"
  class="flex h-10 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-icon transition-colors hover:bg-surface-hover hover:text-icon-hover"
  title="{label} ({formatShortcut(shortcuts.markdownPreview)})"
  aria-label={label}
  aria-keyshortcuts={toAriaKeyshortcuts(shortcuts.markdownPreview)}
  onclick={toggleMarkdownPreview}
>
  {#if editorState.previewing}
    <Pencil size={16} />
  {:else}
    <BookOpen size={16} />
  {/if}
</button>
