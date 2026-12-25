<script lang="ts">
  import ChevronUp from "@lucide/svelte/icons/chevron-up";
  import { toggleNotesPanel } from "@/app/commands/view";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { shortcuts } from "@/app/shortcuts";
  import { editorState } from "@/app/state/editor.svelte";
  import { notesPanelState } from "@/app/state/panel.svelte";
  import { formatByteSize, formatCount } from "@/lib/formatting";
  import { formatShortcut, toAriaKeyshortcuts } from "@/lib/keyboard";

  interface Props {
    /** The button itself, which `NotesPanel` needs to tell its clicks apart */
    element?: HTMLButtonElement;
  }

  let { element = $bindable() }: Props = $props();

  const activeNote = $derived(notekeeper.activeNote);
  const open = $derived(notesPanelState.open);
</script>

<button
  bind:this={element}
  type="button"
  class={[
    "flex h-10 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-xl border border-default px-3 text-left font-medium text-primary transition-colors hover:bg-surface-hover",
    // Fixed, so that editing the title doesn't resize the dock
    activeNote !== null && "w-48 flex-initial",
    open ? "bg-surface-hover" : "bg-base",
  ]}
  title="{open ? 'Close' : 'Open'} note list ({formatShortcut(
    shortcuts.notesPanel,
  )})"
  aria-expanded={open}
  aria-controls={open ? "notes-panel" : undefined}
  aria-keyshortcuts={toAriaKeyshortcuts(shortcuts.notesPanel)}
  onclick={toggleNotesPanel}
>
  <span class="min-w-0 flex-1 truncate">
    {#if activeNote !== null}
      <span class="sr-only">Notes, current: </span>
      {activeNote.title || "Untitled"}
    {:else}
      {formatCount(notekeeper.notes.length, "note")}

      {#if editorState.byteSizeShown}
        <span class="font-normal text-tertiary">
          {formatByteSize(notekeeper.byteSize)}
        </span>
      {/if}
    {/if}
  </span>

  <span
    class={[
      "flex shrink-0 text-icon transition-[rotate]",
      open && "rotate-180",
    ]}><ChevronUp size={14} /></span
  >
</button>
