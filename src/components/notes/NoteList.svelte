<script lang="ts">
  import { tick } from "svelte";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { trashNote } from "@/app/commands/trash";
  import type { SearchMatch } from "@/lib/search";
  import type { Note } from "@/shared/note";
  import NoteItem from "@/components/notes/NoteItem.svelte";
  import Button from "@/components/ui/Button.svelte";

  interface Props {
    items: { note: Note; match?: SearchMatch }[];
    /** Whether the list is filtered, so an empty one reads as no matches */
    searching: boolean;
    /** How many notes "Show more" would add */
    moreCount: number;
    onshowmore: () => void;
    /** Arrow keys past either end, or the last row went away */
    onexit: () => void;
  }

  let { items, searching, moreCount, onshowmore, onexit }: Props = $props();

  const activeId = $derived(notekeeper.activeNote?.id);

  // The list is a single Tab stop, and arrow keys move between rows. The stop
  // must be in the (possibly filtered) list, or there'd be none
  let lastFocusedId = $state<string | null>(null);
  const tabbableId = $derived(
    items.find(({ note }) => note.id === lastFocusedId)?.note.id ??
      items.find(({ note }) => note.id === activeId)?.note.id ??
      items[0]?.note.id,
  );

  let list: HTMLElement;
  let scrolled = $state(false);

  function rows(): HTMLElement[] {
    return [...list.querySelectorAll<HTMLElement>(":scope > [data-note-id]")];
  }

  export function focusFirst() {
    rows()[0]?.focus();
  }

  export function focusLast() {
    rows().at(-1)?.focus();
  }

  async function showMore() {
    const firstNewIndex = items.length;
    onshowmore();
    await tick();
    rows()[firstNewIndex]?.focus();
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

  async function trashRow(row: HTMLElement, index: number) {
    const item = items.find(({ note }) => note.id === row.dataset.noteId);
    if (item === undefined) return;

    await trashNote(item.note);
    await tick();

    if (document.activeElement !== document.body) return;

    const remaining = rows();
    if (remaining.length === 0) onexit();
    else remaining[Math.min(index, remaining.length - 1)].focus();
  }

  function onkeydown(event: KeyboardEvent) {
    const row = rowOf(event.target);
    if (!row) return;

    const all = rows();
    const index = all.indexOf(row);
    if (
      (index === 0 && event.key === "ArrowUp") ||
      (index === all.length - 1 && event.key === "ArrowDown")
    ) {
      event.preventDefault();
      onexit();
      return;
    }

    if (event.key === "Delete") {
      event.preventDefault();
      if (!event.repeat) void trashRow(row, index);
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
  class={[
    "note-list flex flex-1 flex-col gap-0.5 overflow-y-auto px-2.5",
    scrolled && "scrolled",
  ]}
  id="note-list"
  tabindex="-1"
  bind:this={list}
  onscroll={() => (scrolled = list.scrollTop > 0)}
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
    <p class="p-3 text-center text-sm text-secondary">
      {searching ? "No matching notes" : "No notes yet"}
    </p>
  {/each}
  {#if moreCount > 0}
    <Button
      variant="ghost"
      size="sm"
      class="shrink-0 text-secondary hover:text-primary"
      onclick={showMore}
    >
      Show {moreCount} more
    </Button>
  {/if}
</nav>

<style>
  .note-list {
    --fade-height: 1.5rem;
    isolation: isolate;
    scroll-padding-block: calc(var(--fade-height) + 0.25rem);
  }

  .note-list::before,
  .note-list::after {
    content: "";
    position: sticky;
    z-index: 1;
    flex-shrink: 0;
    height: var(--fade-height);
    pointer-events: none;
  }

  .note-list::before {
    top: -1px;
    margin: 0 -0.625rem calc(0.125rem - var(--fade-height));
    background: linear-gradient(
      var(--background-color-surface) 20%,
      transparent
    );
    opacity: 0;
    transition: opacity var(--default-transition-duration);
  }

  .note-list.scrolled::before {
    opacity: 1;
  }

  .note-list::after {
    bottom: -1px;
    margin: 0 -0.625rem;
    background: linear-gradient(
      transparent,
      var(--background-color-surface) 80%
    );
  }
</style>
