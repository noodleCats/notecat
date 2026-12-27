<script lang="ts">
  import { onDestroy, onMount } from "svelte";
  import { cubicOut } from "svelte/easing";
  import { prefersReducedMotion } from "svelte/motion";
  import { scale } from "svelte/transition";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { openNote } from "@/app/commands/notes";
  import { finePointer } from "@/app/state/layout.svelte";
  import {
    notesPanelState,
    setSearchQuery,
    setNotesPanelOpen,
  } from "@/app/state/panel.svelte";
  import { searchNotes, type SearchMatch } from "@/lib/search";
  import { pinnedFirst, type Note } from "@/shared/note";
  import NoteList from "@/components/notes/NoteList.svelte";
  import NotesFooter from "@/components/notes/NotesFooter.svelte";
  import NotesSearch from "@/components/notes/NotesSearch.svelte";

  interface Props {
    /** The button that opens the panel, which closes it by itself */
    toggle: HTMLElement | undefined;
  }

  let { toggle }: Props = $props();

  const INITIAL_NOTE_COUNT = 100;
  const NOTE_BATCH_SIZE = 25;
  const RESULT_BATCH_SIZE = 50;

  const searching = $derived(notesPanelState.searchQuery.trim() !== "");
  const batchSize = $derived(searching ? RESULT_BATCH_SIZE : NOTE_BATCH_SIZE);

  let limit = $derived.by(() => {
    void notesPanelState.searchQuery;
    return searching ? RESULT_BATCH_SIZE : INITIAL_NOTE_COUNT;
  });

  const found = $derived(
    searchNotes(notekeeper.notes, notesPanelState.searchQuery, limit),
  );
  type ListItem = { note: Note; match?: SearchMatch };

  // Reused between updates, as a row updates whenever it's given a new object
  const unfilteredItems = new WeakMap<Note, ListItem>();

  function toListItem(note: Note): ListItem {
    let item = unfilteredItems.get(note);
    if (item === undefined) {
      item = { note };
      unfilteredItems.set(note, item);
    }
    return item;
  }

  const listItems = $derived<ListItem[]>(
    found?.results ??
      pinnedFirst(notekeeper.notes)
        .slice(0, limit)
        .map((note) => toListItem(note)),
  );
  const remaining = $derived(
    (found?.total ?? notekeeper.notes.length) - listItems.length,
  );

  const duration = () => (prefersReducedMotion.current ? 0 : 120);

  let panel: HTMLElement;
  let search: NotesSearch;
  let noteList: NoteList;

  function openFirstNote() {
    const first = listItems[0];
    if (first) void openNote(first.note, first.match);
  }

  // Deleting from the trash asks for confirmation, which mustn't close the
  // panel under it
  function staysOpenFor(target: EventTarget): boolean {
    return (
      target === panel ||
      target === toggle ||
      target instanceof HTMLDialogElement
    );
  }

  // Not `contains`, as a clicked button can be gone by the time this runs
  function ondocumentclick(event: MouseEvent) {
    if (!event.composedPath().some(staysOpenFor)) setNotesPanelOpen(false);
  }

  function onfocusout(event: FocusEvent) {
    const next = event.relatedTarget;
    if (!(next instanceof Element)) return;
    if (panel.contains(next) || toggle?.contains(next)) return;
    if (next.closest("dialog")) return;
    setNotesPanelOpen(false);
  }

  onMount(() => {
    if (finePointer.current) search.focus();
  });

  onDestroy(() => setSearchQuery(""));

  // Escape closes the panel through the app's shortcuts (`returnToNote`)
</script>

<svelte:document onclick={ondocumentclick} />

<!-- Search is at the bottom, so it stays put as the results shrink -->
<aside
  bind:this={panel}
  id="notes-panel"
  aria-label="Notes"
  class="pointer-events-auto absolute bottom-full left-1/2 mb-2 flex max-h-[min(32rem,calc(100dvh-7rem))] w-[min(24rem,calc(100%-1.5rem))] origin-bottom -translate-x-1/2 flex-col overflow-hidden rounded-2xl border border-default bg-surface pt-2.5 shadow-md"
  {onfocusout}
  in:scale={{
    start: 0.975,
    opacity: 1,
    duration: duration(),
    easing: cubicOut,
  }}
>
  <NoteList
    bind:this={noteList}
    items={listItems}
    searching={found !== null}
    moreCount={Math.min(remaining, batchSize)}
    onshowmore={() => (limit += batchSize)}
    onexit={() => search.focus()}
  />
  <NotesFooter>
    <NotesSearch
      bind:this={search}
      matchCount={found?.total ?? null}
      onsubmit={openFirstNote}
      onarrowdown={() => noteList.focusFirst()}
      onarrowup={() => noteList.focusLast()}
    />
  </NotesFooter>
</aside>
