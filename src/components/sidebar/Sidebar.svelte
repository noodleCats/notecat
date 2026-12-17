<script lang="ts">
  import { untrack } from "svelte";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { openNote } from "@/app/commands";
  import { narrowLayout } from "@/app/state/layout.svelte";
  import {
    sidebarState,
    clampSidebarWidth,
    isSidebarShown,
    setSidebarOverlayOpen,
  } from "@/app/state/sidebar.svelte";
  import { searchNotes } from "@/lib/search";
  import type { Note } from "@/shared/note";
  import NoteList from "@/components/sidebar/NoteList.svelte";
  import SidebarFooter from "@/components/sidebar/SidebarFooter.svelte";
  import SidebarResizer from "@/components/sidebar/SidebarResizer.svelte";
  import SidebarSearch from "@/components/sidebar/SidebarSearch.svelte";

  const RESULT_LIMIT = 50;

  let limit = $derived.by(() => {
    void sidebarState.searchQuery;
    return RESULT_LIMIT;
  });

  const found = $derived(
    searchNotes(notekeeper.notes, sidebarState.searchQuery, limit),
  );
  // Reused between updates, as a row updates whenever it's given a new object
  const unfilteredItems = new WeakMap<Note, { note: Note }>();

  function toListItem(note: Note): { note: Note } {
    let item = unfilteredItems.get(note);
    if (item === undefined) {
      item = { note };
      unfilteredItems.set(note, item);
    }
    return item;
  }

  const listItems = $derived(
    found?.results ?? notekeeper.notes.map((note) => toListItem(note)),
  );
  const remaining = $derived(
    found === null ? 0 : found.total - found.results.length,
  );
  const shown = $derived(isSidebarShown());
  const narrow = $derived(narrowLayout.current);

  let dragWidth = $state<number | null>(null);
  const width = $derived(clampSidebarWidth(dragWidth ?? sidebarState.width));

  // In the narrow layout opening a note hides the sidebar, and
  // closing one brings it back
  const activeNoteId = $derived(notekeeper.activeNote?.id ?? null);
  $effect(() => {
    const noNote = activeNoteId === null;
    untrack(() => setSidebarOverlayOpen(noNote));
  });

  let search: SidebarSearch;
  let noteList: NoteList;

  function openFirstNote() {
    const first = listItems[0]?.note;
    if (first) void openNote(first);
  }

  // Escape closes the floating sidebar through the app's shortcuts
  // (`returnToNote`), as opening it doesn't move focus into it
</script>

<aside
  class="flex flex-col overflow-hidden border-r border-border bg-bg-sidebar"
  class:collapsed={!shown}
  class:narrow
  style:--sidebar-width="{width}px"
  inert={!shown}
  id="sidebar"
>
  <SidebarSearch
    bind:this={search}
    matchCount={found?.total ?? null}
    onsubmit={openFirstNote}
    onarrowdown={() => noteList.focusFirst()}
  />
  <NoteList
    bind:this={noteList}
    items={listItems}
    searching={found !== null}
    moreCount={Math.min(remaining, RESULT_LIMIT)}
    onshowmore={() => (limit += RESULT_LIMIT)}
    onexittop={() => search.focus()}
  />
  <SidebarFooter />
</aside>
{#if narrow}
  <!-- Tapping beside the floating sidebar or pressing Escape dismisses it -->
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    id="sidebar-backdrop"
    class="absolute inset-0 z-10 bg-black/40"
    class:open={shown}
    aria-hidden="true"
    onclick={() => setSidebarOverlayOpen(false)}
  ></div>
{/if}
<SidebarResizer {width} bind:dragWidth hidden={!shown || narrow} />

<style>
  #sidebar:not(.narrow) {
    flex-shrink: 0;
    width: var(--sidebar-width);
    /* Front-loaded both ways, so a toggle responds at once */
    transition: margin-left var(--default-transition-duration) ease;
  }

  #sidebar:not(.narrow).collapsed {
    margin-left: calc(-1 * var(--sidebar-width));
    visibility: hidden;
    transition:
      margin-left var(--default-transition-duration) ease,
      visibility 0s var(--default-transition-duration);
  }

  #sidebar.narrow {
    position: absolute;
    inset-block: 0;
    left: 0;
    z-index: 20;
    width: min(20rem, 85%);
    box-shadow:
      0 20px 25px -5px rgb(0 0 0 / 0.1),
      0 8px 10px -6px rgb(0 0 0 / 0.1);
    transition: translate var(--default-transition-duration) ease-out;
  }

  #sidebar.narrow.collapsed {
    translate: -100%;
    visibility: hidden;
    transition:
      translate var(--default-transition-duration) ease-in,
      visibility 0s var(--default-transition-duration);
  }

  #sidebar-backdrop {
    opacity: 0;
    pointer-events: none;
    transition: opacity var(--default-transition-duration);

    &.open {
      opacity: 1;
      pointer-events: auto;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    #sidebar:not(.narrow),
    #sidebar:not(.narrow).collapsed,
    #sidebar.narrow,
    #sidebar.narrow.collapsed,
    #sidebar-backdrop {
      transition: none;
    }
  }
</style>
