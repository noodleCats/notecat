<script lang="ts">
  import { onMount } from "svelte";
  import Plus from "@lucide/svelte/icons/plus";
  import Search from "@lucide/svelte/icons/search";
  import X from "@lucide/svelte/icons/x";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { createNoteAndFocus } from "@/app/commands";
  import { narrowLayout } from "@/app/state/layout.svelte";
  import {
    sidebarState,
    isSidebarShown,
    setSearchQuery,
    setSidebarOverlayOpen,
    setSidebarWidth,
  } from "@/app/state/sidebar.svelte";
  import { searchNotes } from "@/lib/search";
  import { formatCount } from "@/lib/formatting";
  import NoteItem from "@/components/sidebar/NoteItem.svelte";
  import SidebarFooter from "@/components/sidebar/SidebarFooter.svelte";

  const query = $derived(sidebarState.searchQuery);
  // null when not searching
  const found = $derived(searchNotes(notekeeper.notes, query));
  const listItems = $derived(
    found?.results ??
      notekeeper.notes.map((note) => ({ note, match: undefined })),
  );
  const notes = $derived(listItems.map(({ note }) => note));
  const activeNote = $derived(notekeeper.activeNote);
  const sidebarVisible = $derived(isSidebarShown());
  const narrow = $derived(narrowLayout.current);

  // The note list is a single Tab stop; arrow keys move between rows.
  // The stop is the last row focused, else the active note, else the first.
  // Each must be in the (possibly filtered) list, or there'd be no stop.
  let lastFocusedId = $state<string | null>(null);
  const tabbableId = $derived(
    notes.find((note) => note.id === lastFocusedId)?.id ??
      notes.find((note) => note.id === activeNote?.id)?.id ??
      notes[0]?.id,
  );

  function rowOf(target: EventTarget | null): HTMLElement | null {
    return target instanceof HTMLElement
      ? target.closest<HTMLElement>("[data-note-id]")
      : null;
  }

  function onListFocusin(event: FocusEvent) {
    const id = rowOf(event.target)?.dataset.noteId;
    if (id) lastFocusedId = id;
  }

  function onListKeydown(event: KeyboardEvent) {
    const row = rowOf(event.target);
    if (!row) return;

    const rows = [
      ...noteList.querySelectorAll<HTMLElement>(":scope > [data-note-id]"),
    ];
    const index = rows.indexOf(row);
    if (index === 0 && event.key === "ArrowUp") {
      event.preventDefault();
      searchInput.focus();
      return;
    }

    const next = {
      ArrowDown: rows[index + 1],
      ArrowUp: rows[index - 1],
      Home: rows[0],
      End: rows.at(-1),
    }[event.key];

    if (next === undefined) return;
    event.preventDefault();
    next.focus();
  }

  // assigned with bind:this, and only accessed in
  // an event listener that gets attached in onMount so I guess that's fine
  let sidebar: HTMLElement;
  let resizer: HTMLDivElement;
  let noteList: HTMLElement;
  let searchInput: HTMLInputElement;

  function onSearchKeydown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      if (query === "") searchInput.blur();
      else setSearchQuery("");
    } else if (event.key === "Enter") {
      const first = notes[0];
      if (first) void notekeeper.selectNote(first.id);
    } else if (event.key === "ArrowDown") {
      noteList.querySelector<HTMLElement>(":scope > [data-note-id]")?.focus();
    } else {
      return;
    }
    event.preventDefault();
  }

  function onSidebarKeydown(event: KeyboardEvent) {
    if (!narrow || event.defaultPrevented || event.key !== "Escape") return;
    event.preventDefault();
    setSidebarOverlayOpen(false);
  }

  function clearSearch() {
    setSearchQuery("");
    searchInput.focus();
  }

  const MIN_WIDTH = 240;
  const KEYBOARD_STEP = 16;

  function maxWidth() {
    const parentWidth = sidebar.parentElement?.offsetWidth ?? window.innerWidth;
    return Math.max(parentWidth * 0.5, MIN_WIDTH);
  }

  function clampWidth(width: number) {
    return Math.min(Math.max(width, MIN_WIDTH), maxWidth());
  }

  function onresize(resizeEvent: MouseEvent) {
    resizeEvent.preventDefault();

    const startX = resizeEvent.clientX;
    const startWidth = sidebar.offsetWidth;

    let latestX = startX;
    let rafId: number | null = null;
    let newWidth: number | null = null;

    const onMouseMove = (moveEvent: MouseEvent) => {
      latestX = moveEvent.clientX;

      if (rafId !== null) return;

      rafId = requestAnimationFrame(() => {
        newWidth = clampWidth(startWidth + latestX - startX);
        sidebar.style.width = `${newWidth}px`;

        rafId = null;
      });
    };

    const onMouseUp = () => {
      if (newWidth) {
        setSidebarWidth(newWidth);
      }
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  }

  function onResizerKeydown(event: KeyboardEvent) {
    // Not offsetWidth: it lags behind mid-transition when the key repeats
    const current = sidebarState.width;
    const target = {
      ArrowLeft: current - KEYBOARD_STEP,
      ArrowRight: current + KEYBOARD_STEP,
      Home: MIN_WIDTH,
      End: maxWidth(),
    }[event.key];

    if (target === undefined) return;
    event.preventDefault();

    const newWidth = clampWidth(target);
    sidebar.style.width = `${newWidth}px`;
    setSidebarWidth(newWidth);
  }

  onMount(() => {
    sidebar.style.width = `${sidebarState.width}px`;

    resizer.addEventListener("mousedown", onresize);
    return () => {
      resizer.removeEventListener("mousedown", onresize);
    };
  });
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions (Escape, delegated from its controls) -->
<aside
  class="flex flex-col overflow-hidden border-r border-border bg-bg-sidebar"
  class:collapsed={!sidebarVisible}
  class:narrow
  inert={!sidebarVisible}
  id="sidebar"
  bind:this={sidebar}
  onkeydown={onSidebarKeydown}
>
  <div class="flex items-center gap-1 border-b border-border px-2 py-1.5">
    <search
      class="flex min-w-0 flex-1 items-center gap-2 rounded-sm px-1.5 text-icon transition-colors focus-within:bg-bg-sidebar-hover hover:bg-bg-sidebar-hover"
      id="sidebar-search"
    >
      <span class="flex shrink-0"><Search size={16} /></span>
      <input
        bind:this={searchInput}
        type="search"
        class="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-text outline-none placeholder:text-text-tertiary pointer-coarse:text-base"
        placeholder="Search..."
        aria-label="Search notes"
        aria-controls="note-list"
        autocomplete="off"
        spellcheck="false"
        value={query}
        oninput={(event) => setSearchQuery(event.currentTarget.value)}
        onkeydown={onSearchKeydown}
      />
      {#if query}
        <!-- Not a Tab stop, like the native clear button; Escape clears too -->
        <button
          type="button"
          tabindex="-1"
          class="-mr-0.5 flex shrink-0 cursor-pointer rounded-sm p-0.5 transition-colors hover:text-icon-hover"
          title="Clear search"
          aria-label="Clear search"
          onclick={clearSearch}
        >
          <X size={14} />
        </button>
      {/if}
      <p class="sr-only" aria-live="polite">
        {found === null ? "" : formatCount(found.total, "matching note")}
      </p>
    </search>
    <button
      type="button"
      class="cursor-pointer rounded-sm p-1.5 text-icon transition-colors hover:bg-bg-sidebar-hover hover:text-icon-hover"
      title="New note"
      aria-label="New note"
      onclick={createNoteAndFocus}
    >
      <Plus size={20} />
    </button>
  </div>

  <!-- tabindex -1: Firefox otherwise makes the scroller its own Tab stop -->
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions (delegated from the rows) -->
  <nav
    class="flex flex-1 flex-col gap-1 overflow-y-auto p-3"
    id="note-list"
    tabindex="-1"
    bind:this={noteList}
    onfocusin={onListFocusin}
    onkeydown={onListKeydown}
  >
    {#if notes.length > 0}
      {#each listItems as { note, match } (note.id)}
        <NoteItem
          {note}
          {match}
          isActive={note.id === activeNote?.id}
          tabbable={note.id === tabbableId}
        />
      {/each}
    {:else if found !== null}
      <p class="p-3 text-center text-sm text-text-secondary">
        No matching notes
      </p>
    {/if}
  </nav>

  <SidebarFooter />
</aside>
{#if narrow}
  <!-- Tapping beside the floating sidebar dismisses it; Escape does too -->
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    id="sidebar-backdrop"
    class="absolute inset-0 z-10 bg-black/40"
    class:open={sidebarVisible}
    aria-hidden="true"
    onclick={() => setSidebarOverlayOpen(false)}
  ></div>
{/if}
<!-- Window splitter pattern: a focusable separator is interactive -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
  class="relative -mx-1.5 w-3 cursor-col-resize"
  class:hidden={!sidebarVisible || narrow}
  id="resizer"
  role="separator"
  aria-label="Resize sidebar"
  aria-controls="sidebar"
  aria-orientation="vertical"
  aria-valuenow={Math.round(sidebarState.width)}
  aria-valuemin={MIN_WIDTH}
  tabindex="0"
  bind:this={resizer}
  onkeydown={onResizerKeydown}
></div>

<style>
  #sidebar {
    width: 240px;
    min-width: 240px;
    transition:
      width var(--default-transition-duration),
      min-width var(--default-transition-duration),
      border-right-width var(--default-transition-duration);
  }

  #sidebar > :global(*) {
    opacity: 1;
    transition: opacity 0.05s 0.05s;
  }

  /* Hides fully; the toggle lives in the header */
  #sidebar.collapsed {
    width: 0 !important;
    min-width: 0;
    border-right-width: 0;
  }

  #sidebar.collapsed > :global(*) {
    opacity: 0;
    visibility: hidden;
    transition-delay: 0s;
  }

  #sidebar.narrow {
    position: absolute;
    inset-block: 0;
    left: 0;
    z-index: 20;
    width: min(20rem, 85%) !important;
    min-width: 0;
    box-shadow:
      0 20px 25px -5px rgb(0 0 0 / 0.1),
      0 8px 10px -6px rgb(0 0 0 / 0.1);
    transition: translate var(--default-transition-duration) ease-out;
  }

  /* Hidden only once it has slid out of view */
  #sidebar.narrow.collapsed {
    width: min(20rem, 85%) !important;
    border-right-width: 1px;
    translate: -100%;
    visibility: hidden;
    transition:
      translate var(--default-transition-duration) ease-in,
      visibility 0s var(--default-transition-duration);
  }

  /* The panel moves as a whole, so its contents stay put */
  #sidebar.narrow > :global(*) {
    opacity: 1;
    visibility: inherit;
    transition: none;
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
    #sidebar,
    #sidebar.narrow,
    #sidebar.narrow.collapsed,
    #sidebar > :global(*),
    #sidebar-backdrop {
      transition: none;
    }
  }

  /* The clear button above replaces the native one */
  #sidebar-search input::-webkit-search-cancel-button {
    appearance: none;
  }
</style>
