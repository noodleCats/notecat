<script lang="ts">
  import { flushSync, onDestroy, tick, untrack } from "svelte";
  import Pin from "@lucide/svelte/icons/pin";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { movePin, togglePin } from "@/app/commands/notes";
  import { trashNote } from "@/app/commands/trash";
  import { nearestPlace, trackDrag } from "@/lib/drag";
  import type { SearchMatch } from "@/lib/search";
  import { createSlide } from "@/lib/slide";
  import { compareNewestFirst, isPinned, type Note } from "@/shared/note";
  import NoteItem from "@/components/notes/NoteItem.svelte";
  import Button from "@/components/ui/Button.svelte";

  interface Item {
    note: Note;
    match?: SearchMatch;
  }

  interface Props {
    items: Item[];
    /** Whether the list is filtered, so an empty one reads as no matches */
    searching: boolean;
    /**
     * How many notes `onshowmore` would add. Search results have a button for
     * it, and otherwise it's called when scrolling near the end
     */
    moreCount: number;
    onshowmore: () => void;
    /** Arrow keys past either end, or the last row went away */
    onexit: () => void;
  }

  let { items, searching, moreCount, onshowmore, onexit }: Props = $props();

  const UNPIN_DISTANCE = 8;
  const MIN_FIRST_PIN_DISTANCE = 14;
  /** Stops the list from cutting off the dragged row's outline */
  const HELD_MARGIN = 2;

  const activeId = $derived(notekeeper.activeNote?.id);

  type GroupMarker = "Pinned" | "Notes";

  /** Where to show a note while it's being dragged or its move is saving */
  interface Placement {
    note: Note;
    pinIndex: number | null;
  }

  interface HeldRow {
    row: HTMLElement;
    grabOffset: number;
    initialPinIndex: number | null;
    initialMarkers: GroupMarker[];
    firstPinThreshold: number | null;
  }

  let placement = $state.raw<Placement | null>(null);
  let held = $state.raw<HeldRow | null>(null);

  const arranged = $derived.by(() => {
    const moved = items.find(({ note }) => note.id === placement?.note.id);
    if (searching || placement === null || moved === undefined) return items;

    const others = items.filter((item) => item !== moved);
    const nextByDate = others.findIndex(
      ({ note }) => !isPinned(note) && compareNewestFirst(moved.note, note) < 0,
    );
    return others.toSpliced(
      placement.pinIndex ?? (nextByDate === -1 ? others.length : nextByDate),
      0,
      moved,
    );
  });

  function showsAsPinned(note: Note): boolean {
    return note.id === placement?.note.id
      ? placement.pinIndex !== null
      : isPinned(note);
  }

  // Search results are sorted by relevance, so pinned notes aren't grouped
  const pinnedCount = $derived(
    searching ? 0 : arranged.filter(({ note }) => showsAsPinned(note)).length,
  );

  const entries = $derived.by((): (Item | GroupMarker)[] => {
    // Keep the marker of an emptied group until the drag ends. Otherwise, the
    // list would shrink under the mouse
    const kept = searching ? [] : (held?.initialMarkers ?? []);
    if (pinnedCount === 0 && !kept.includes("Pinned")) return arranged;

    const rest = arranged.slice(pinnedCount);
    return [
      "Pinned",
      ...arranged.slice(0, pinnedCount),
      ...(rest.length > 0 || kept.includes("Notes")
        ? (["Notes"] as const)
        : []),
      ...rest,
    ];
  });

  function keyOf(entry: Item | GroupMarker): string {
    return typeof entry === "string" ? entry : entry.note.id;
  }

  // The list is a single Tab stop, and arrow keys move between rows. The stop
  // must be in the (possibly filtered) list, or there'd be none
  let lastFocusedId = $state<string | null>(null);
  const tabbableId = $derived(
    items.find(({ note }) => note.id === lastFocusedId)?.note.id ??
      items.find(({ note }) => note.id === activeId)?.note.id ??
      arranged[0]?.note.id,
  );

  const dropsInPinned = $derived(
    held !== null && placement !== null && placement.pinIndex !== null,
  );

  let list: HTMLElement;
  let scrolled = $state(false);

  const slide = createSlide((scroller) =>
    [
      ...scroller.querySelectorAll<HTMLElement>(
        ":scope > :is([data-note-id], h2)",
      ),
    ].filter((element) => element !== held?.row),
  );

  // A string, so the effect below only runs when the order actually changes
  const arrangement = $derived(
    searching ? null : entries.map((entry) => keyOf(entry)).join(" "),
  );
  let previousArrangement: string | null = null;

  $effect.pre(() => {
    const moved =
      previousArrangement !== null &&
      arrangement !== null &&
      // Loading more notes only adds rows to the end, so nothing moves
      !arrangement.startsWith(`${previousArrangement} `);
    previousArrangement = arrangement;
    if (moved) untrack(() => slide.prepare(list));
  });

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

  function onscroll() {
    // A last scroll event can arrive after the list has closed
    if (!list) return;

    const { scrollTop, scrollHeight, clientHeight } = list;
    scrolled = scrollTop > 0;

    const distanceLeft = scrollHeight - clientHeight - scrollTop;
    if (!searching && moreCount > 0 && distanceLeft < clientHeight * 2)
      onshowmore();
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

  async function togglePinOfRow(row: HTMLElement, index: number) {
    const item = items.find(({ note }) => note.id === row.dataset.noteId);
    if (item === undefined) return;

    await togglePin(item.note);
    await tick();

    // Rows lose focus when they're moved in the DOM
    if (document.activeElement !== document.body) return;

    if (row.isConnected) row.focus();
    else rows()[index]?.focus();
  }

  async function place(note: Note, pinIndex: number | null) {
    placement = { note, pinIndex };
    await movePin(note, pinIndex);
    placement = null;
  }

  async function shiftPinOfRow(row: HTMLElement, offset: number) {
    const from = arranged.findIndex(
      ({ note }) => note.id === row.dataset.noteId,
    );
    const to = from + offset;
    if (placement !== null || from >= pinnedCount) return;
    if (to < 0 || to >= pinnedCount) return;

    void place(arranged[from].note, to);
    await tick();

    if (document.activeElement === document.body) row.focus();
    row.scrollIntoView({ block: "nearest" });
  }

  function onpointerdown(event: PointerEvent) {
    const row = rowOf(event.target);
    const note = items.find(
      (item) => item.note.id === row?.dataset.noteId,
    )?.note;
    if (row === null || note === undefined) return;

    // Dragging with touch should scroll the list instead
    if (event.button !== 0 || event.pointerType !== "mouse") return;
    if (event.target instanceof Element && event.target.closest("button"))
      return;
    if (searching || placement !== null) return;

    const mouse = event.clientY;
    const grabOffset = mouse - row.getBoundingClientRect().top;
    callOffDrag = trackDrag(event, list, {
      onstart: () => pickUp(row, note, grabOffset, mouse),
      onmove: dragTo,
      onend: letGo,
    });
  }

  let callOffDrag: (() => void) | undefined;

  onDestroy(() => {
    held = null;
    callOffDrag?.();
  });

  function pickUp(
    row: HTMLElement,
    note: Note,
    grabOffset: number,
    mouse: number,
  ) {
    // The row might still be animating from its last move
    for (const animation of row.getAnimations()) animation.cancel();

    const index = arranged.findIndex((item) => item.note.id === note.id);
    const initialPinIndex = index < pinnedCount ? index : null;
    const [first] = rows();
    const distance = Math.max(
      row.offsetTop - first.offsetTop - row.offsetHeight / 2,
      MIN_FIRST_PIN_DISTANCE,
    );
    held = {
      row,
      grabOffset,
      initialPinIndex,
      initialMarkers: entries.filter((entry) => typeof entry === "string"),
      firstPinThreshold:
        pinnedCount > 0 ? null : mouse + list.scrollTop - distance,
    };
    placement = { note, pinIndex: initialPinIndex };
  }

  function topUnderMouse({ grabOffset }: HeldRow, mouse: number): number {
    const { top } = list.getBoundingClientRect();
    return mouse - grabOffset - top + list.scrollTop;
  }

  function findPinIndex(heldRow: HeldRow, mouse: number): number | null {
    const { row, firstPinThreshold } = heldRow;

    // Showing the "Pinned" heading shifts the other rows, so their positions
    // can't be used here
    if (firstPinThreshold !== null)
      return mouse + list.scrollTop < firstPinThreshold ? 0 : null;

    const gap = Number.parseFloat(getComputedStyle(list).rowGap);
    const heading = list.querySelector<HTMLElement>(":scope > h2");
    const start = heading ? heading.offsetTop + heading.offsetHeight + gap : 0;
    const spaces = rows()
      .slice(0, pinnedCount)
      .filter((other) => other !== row)
      .map((other) => other.offsetHeight + gap);
    const end = spaces.reduce((sum, space) => sum + space, start);

    const top = topUnderMouse(heldRow, mouse);
    return top < end + UNPIN_DISTANCE ? nearestPlace(top, start, spaces) : null;
  }

  function dragTo(mouse: number) {
    if (held === null || placement === null) return;
    const { row } = held;
    if (searching || !row.isConnected) {
      callOffDrag?.();
      return;
    }

    const pinIndex = findPinIndex(held, mouse);
    if (pinIndex !== placement.pinIndex) {
      placement = { ...placement, pinIndex };
      flushSync();
      slide.play(list);
    }

    const highest = list.scrollTop + HELD_MARGIN;
    const lowest =
      list.scrollTop + list.clientHeight - row.offsetHeight - HELD_MARGIN;
    const top = topUnderMouse(held, mouse);
    const shownTop = Math.max(highest, Math.min(top, lowest));
    row.style.translate = `0 ${shownTop - row.offsetTop}px`;
  }

  function letGo(dropped: boolean) {
    if (held === null || placement === null) return;
    const { row, initialPinIndex } = held;
    const { note, pinIndex } = placement;
    const moved = dropped && pinIndex !== initialPinIndex;

    held = null;
    slide.prepare(list);
    row.style.translate = "";
    if (!moved) placement = null;
    flushSync();
    slide.play(list, row);

    if (document.activeElement === document.body)
      row.focus({ preventScroll: true });
    if (moved) void place(note, pinIndex);
  }

  function onkeydown(event: KeyboardEvent) {
    const row = rowOf(event.target);
    if (!row) return;

    if (
      event.altKey &&
      (event.key === "ArrowUp" || event.key === "ArrowDown")
    ) {
      event.preventDefault();
      void shiftPinOfRow(row, event.key === "ArrowUp" ? -1 : 1);
      return;
    }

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

    if (
      event.key.toLowerCase() === "p" &&
      !(event.ctrlKey || event.altKey || event.metaKey)
    ) {
      event.preventDefault();
      if (!event.repeat) void togglePinOfRow(row, index);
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
    "note-list relative flex flex-1 flex-col gap-0.5 overflow-y-auto px-2.5",
    scrolled && "scrolled",
    held && "*:pointer-events-none",
  ]}
  id="note-list"
  tabindex="-1"
  bind:this={list}
  {onscroll}
  {onfocusin}
  {onkeydown}
  {onpointerdown}
>
  {#each entries as entry (keyOf(entry))}
    {#if entry === "Pinned"}
      <h2
        class={[
          "flex items-center gap-1.5 px-2.5 pb-1 text-xs font-medium transition-colors",
          dropsInPinned ? "text-primary" : "text-tertiary",
        ]}
      >
        <Pin size={12} class="fill-current" />
        {entry}
      </h2>
    {:else if entry === "Notes"}
      <!-- Looks like a plain divider, but screen readers need the name -->
      <h2 class="mx-2.5 my-2 h-px shrink-0 bg-(--border-color-default)">
        <span class="sr-only">{entry}</span>
      </h2>
    {:else}
      <NoteItem
        note={entry.note}
        match={entry.match}
        isActive={entry.note.id === activeId}
        tabbable={entry.note.id === tabbableId}
        dropsPinned={held && placement?.note.id === entry.note.id
          ? placement.pinIndex !== null
          : undefined}
      />
    {/if}
  {:else}
    <p class="p-3 text-center text-sm text-secondary">
      {searching ? "No matching notes" : "No notes yet"}
    </p>
  {/each}
  {#if searching && moreCount > 0}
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
    /* Stops the browser from adjusting the scroll position when rows move,
    since createSlide animates them instead */
    overflow-anchor: none;
    scroll-padding-block: calc(var(--fade-height) + 0.25rem);
  }

  .note-list::before,
  .note-list::after {
    content: "";
    position: sticky;
    z-index: 2;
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
