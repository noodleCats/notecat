<script lang="ts">
  import { tick } from "svelte";
  import { requestDeleteNote, restoreNote } from "@/app/commands/trash";
  import type { Note } from "@/shared/note";
  import TrashItem from "@/components/sidebar/TrashItem.svelte";

  interface Props {
    notes: Note[];
    /** Called once the last row is gone, since focus can't stay here */
    onemptied: () => void;
  }

  let { notes, onemptied }: Props = $props();

  const id = $props.id();
  const hintId = `${id}-hint`;

  // Like the note list, the trash is a single Tab stop and arrow keys move
  // between rows
  let lastFocusedId = $state<string | null>(null);
  const tabbableId = $derived(
    notes.find((note) => note.id === lastFocusedId)?.id ?? notes[0]?.id,
  );

  // The list itself is gone once the trash empties, so rows are found from here
  let drawer: HTMLElement;

  function rows(): HTMLElement[] {
    return [...drawer.querySelectorAll<HTMLElement>("[data-note-id]")];
  }

  function rowOf(target: EventTarget | null): HTMLElement | null {
    return target instanceof HTMLElement
      ? target.closest<HTMLElement>("[data-note-id]")
      : null;
  }

  function onfocusin(event: FocusEvent) {
    const rowId = rowOf(event.target)?.dataset.noteId;
    if (rowId) lastFocusedId = rowId;
  }

  /**
   * Both actions remove the row when they succeed, so focus moves to the row
   * that takes its place
   */
  async function act(
    row: HTMLElement,
    index: number,
    action: (note: Note) => Promise<void>,
  ) {
    const note = notes.find((candidate) => candidate.id === row.dataset.noteId);
    if (note === undefined) return;

    await action(note);
    await tick();

    // Focus only falls back to the page when the row went away. Otherwise
    // the action was cancelled, or the user has moved on
    if (document.activeElement !== document.body) return;

    const remaining = rows();
    if (remaining.length === 0) {
      onemptied();
      return;
    }
    remaining[Math.min(index, remaining.length - 1)].focus();
  }

  function onkeydown(event: KeyboardEvent) {
    // A focused action button handles its own keys
    if (event.target instanceof HTMLButtonElement) return;

    const row = rowOf(event.target);
    if (!row) return;

    const all = rows();
    const index = all.indexOf(row);

    switch (event.key) {
      case "ArrowDown":
        all[index + 1]?.focus();
        break;
      case "ArrowUp":
        all[index - 1]?.focus();
        break;
      case "Home":
        all[0]?.focus();
        break;
      case "End":
        all.at(-1)?.focus();
        break;
      case "Enter":
        void act(row, index, restoreNote);
        break;
      case "Delete":
        void act(row, index, requestDeleteNote);
        break;
      default:
        return;
    }

    event.preventDefault();
  }
</script>

<!-- Firefox otherwise makes the scroller its own Tab stop -->
<div
  class="trash-drawer max-h-[40vh] overflow-y-auto px-2.5 pt-2.5"
  id="trash-drawer"
  tabindex="-1"
  bind:this={drawer}
>
  {#if notes.length === 0}
    <p class="p-3 text-center text-sm text-secondary">Trash is empty</p>
  {:else}
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <div
      class="flex flex-col gap-0.5"
      role="list"
      aria-label="Trash"
      {onfocusin}
      {onkeydown}
    >
      {#each notes as note (note.id)}
        <TrashItem {note} tabbable={note.id === tabbableId} {hintId} />
      {/each}
    </div>
  {/if}
  <p id={hintId} class="sr-only">
    Press Enter to restore, or Delete to delete forever
  </p>
</div>

<style>
  .trash-drawer {
    --fade-height: 0.75rem;
    isolation: isolate;
    scroll-padding-block: 0.625rem calc(var(--fade-height) + 0.25rem);
  }

  .trash-drawer::after {
    content: "";
    display: block;
    position: sticky;
    bottom: -1px;
    z-index: 1;
    height: var(--fade-height);
    margin-inline: -0.625rem;
    pointer-events: none;
    background: linear-gradient(
      transparent,
      var(--background-color-sidebar) 80%
    );
  }
</style>
