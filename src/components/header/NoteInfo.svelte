<script lang="ts">
  import Info from "@lucide/svelte/icons/info";
  import { cubicOut } from "svelte/easing";
  import { prefersReducedMotion } from "svelte/motion";
  import { scale } from "svelte/transition";
  import { formatDate } from "@/lib/formatting";
  import type { Note } from "@/shared/note";
  import RelativeTime from "@/components/ui/RelativeTime.svelte";

  interface Props {
    note: Note;
    /** Shown on phones, which don't have room for them in the header */
    counts: string[];
  }

  let { note, counts }: Props = $props();

  const id = $props.id();
  const panelId = `${id}-panel`;

  const dates = $derived([
    { label: "Created", timestamp: note.createdAt },
    { label: "Updated", timestamp: note.updatedAt },
  ]);

  let open = $state(false);
  let root: HTMLDivElement;

  const duration = () => (prefersReducedMotion.current ? 0 : 120);

  // Marked as handled, so Escape doesn't also go back to the note. Captured, as
  // the app's shortcuts were listening on the document first
  function ondocumentkeydown(event: KeyboardEvent) {
    if (event.key !== "Escape" || !open) return;
    open = false;
    event.preventDefault();
  }

  function onfocusout(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    if (next !== null && !root.contains(next)) open = false;
  }

  // Clicks on unfocusable parts of the page don't say where focus went
  function ondocumentclick(event: MouseEvent) {
    if (!root.contains(event.target as Node)) open = false;
  }
</script>

<svelte:document
  onclick={ondocumentclick}
  onkeydowncapture={ondocumentkeydown}
/>

<div
  bind:this={root}
  id="note-info"
  class="relative shrink-0 sm:-mr-1 sm:-ml-1.5"
  {onfocusout}
>
  <button
    type="button"
    class="block cursor-pointer rounded-sm p-1.5 text-icon transition-colors hover:bg-bg-hover hover:text-icon-hover aria-expanded:bg-bg-hover aria-expanded:text-icon-hover"
    title="Note info"
    aria-label="Note info"
    aria-expanded={open}
    aria-controls={open ? panelId : undefined}
    onclick={() => (open = !open)}
  >
    <Info size={20} class="sm:size-4" />
  </button>

  {#if open}
    <div
      id={panelId}
      class="absolute top-full right-0 z-10 mt-1 flex w-max origin-top-right flex-col gap-2.5 rounded-xl border border-border bg-bg-sidebar px-3.5 py-3 text-sm shadow-md"
      in:scale={{
        start: 0.975,
        opacity: 1,
        duration: duration(),
        easing: cubicOut,
      }}
    >
      <div class="text-text-secondary tabular-nums sm:hidden">
        {#each counts as count, index (index)}
          <p>{count}</p>
        {/each}
      </div>
      {#each dates as { label, timestamp } (label)}
        <div>
          <p class="text-text"><RelativeTime {timestamp} {label} /></p>
          <p class="text-text-secondary">{formatDate(timestamp)}</p>
        </div>
      {/each}
    </div>
  {/if}
</div>
