<script lang="ts">
  import Plus from "@lucide/svelte/icons/plus";
  import Search from "@lucide/svelte/icons/search";
  import X from "@lucide/svelte/icons/x";
  import { createNoteAndFocus } from "@/app/commands";
  import { sidebarState, setSearchQuery } from "@/app/state/sidebar.svelte";
  import { formatCount } from "@/lib/formatting";
  import { isComposing } from "@/lib/keyboard";

  interface Props {
    /** Announced to screen readers. `null` when not searching */
    matchCount: number | null;

    onsubmit: () => void;
    onarrowdown: () => void;
  }

  let { matchCount, onsubmit, onarrowdown }: Props = $props();

  const query = $derived(sidebarState.searchQuery);

  let input: HTMLInputElement;

  export function focus() {
    input.focus();
  }

  function onkeydown(event: KeyboardEvent) {
    if (isComposing(event)) return;

    switch (event.key) {
      case "Escape":
        // With nothing to clear, Escape is left to the app, which goes
        // back to the note
        if (query === "") return;
        setSearchQuery("");
        break;
      case "Enter":
        onsubmit();
        break;
      case "ArrowDown":
        onarrowdown();
        break;
      default:
        return;
    }

    event.preventDefault();
  }

  function clearSearch() {
    setSearchQuery("");
    input.focus();
  }
</script>

<div class="flex items-center gap-1 border-b border-border px-2 py-1.5">
  <search
    class="flex min-w-0 flex-1 items-center gap-2 rounded-sm px-1.5 text-icon transition-colors focus-within:bg-bg-sidebar-hover hover:bg-bg-sidebar-hover"
    id="sidebar-search"
  >
    <span class="flex shrink-0"><Search size={16} /></span>
    <input
      bind:this={input}
      type="search"
      class="min-w-0 flex-1 bg-transparent py-1.5 text-sm text-text outline-none placeholder:text-text-tertiary pointer-coarse:text-base"
      placeholder="Search..."
      aria-label="Search notes"
      aria-controls="note-list"
      autocomplete="off"
      spellcheck="false"
      value={query}
      oninput={(event) => setSearchQuery(event.currentTarget.value)}
      {onkeydown}
    />
    {#if query}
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
      {matchCount === null ? "" : formatCount(matchCount, "matching note")}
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

<style>
  /* The clear button above replaces the native one */
  #sidebar-search input::-webkit-search-cancel-button {
    appearance: none;
  }
</style>
