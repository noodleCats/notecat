<script lang="ts">
  import { notekeeper } from "@/app/notekeeper.svelte";
  import type { SearchMatch } from "@/lib/search";
  import type { Note } from "@/shared/note";
  import NoteItem from "@/components/sidebar/NoteItem.svelte";

  interface Props {
    items: { note: Note; match?: SearchMatch }[];
    /** Whether the list is filtered, so an empty one reads as no matches */
    searching: boolean;
    /** ArrowUp on the first row */
    onexittop: () => void;
  }

  let { items, searching, onexittop }: Props = $props();

  const activeId = $derived(notekeeper.activeNote?.id);

  // The list is a single Tab stop. Arrow keys move between rows.
  // The stop is the last row focused, else the active note, else the first.
  // Each must be in the (possibly filtered) list, or there'd be no stop
  let lastFocusedId = $state<string | null>(null);
  const tabbableId = $derived(
    items.find(({ note }) => note.id === lastFocusedId)?.note.id ??
      items.find(({ note }) => note.id === activeId)?.note.id ??
      items[0]?.note.id,
  );

  let list: HTMLElement;

  function rows(): HTMLElement[] {
    return [...list.querySelectorAll<HTMLElement>(":scope > [data-note-id]")];
  }

  export function focusFirst() {
    rows()[0]?.focus();
  }

  function rowOf(target: EventTarget | null): HTMLElement | null {
    return target instanceof HTMLElement
      ? target.closest<HTMLElement>("[data-note-id]")
      : null;
  }

  function onfocusin(event: FocusEvent) {
    const id = rowOf(event.target)?.dataset.noteId;
    if (id) lastFocusedId = id;
  }

  function onkeydown(event: KeyboardEvent) {
    const row = rowOf(event.target);
    if (!row) return;

    const all = rows();
    const index = all.indexOf(row);
    if (index === 0 && event.key === "ArrowUp") {
      event.preventDefault();
      onexittop();
      return;
    }

    const next = {
      ArrowDown: all[index + 1],
      ArrowUp: all[index - 1],
      Home: all[0],
      End: all.at(-1),
    }[event.key];

    if (next === undefined) return;
    event.preventDefault();
    next.focus();
  }
</script>

<!-- Firefox otherwise makes the scroller its own Tab stop -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<nav
  class="flex flex-1 flex-col gap-1 overflow-y-auto p-3"
  id="note-list"
  tabindex="-1"
  bind:this={list}
  {onfocusin}
  {onkeydown}
>
  {#each items as { note, match } (note.id)}
    <NoteItem
      {note}
      {match}
      isActive={note.id === activeId}
      tabbable={note.id === tabbableId}
    />
  {:else}
    {#if searching}
      <p class="p-3 text-center text-sm text-text-secondary">
        No matching notes
      </p>
    {/if}
  {/each}
</nav>
