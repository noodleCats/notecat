<script lang="ts">
  import Info from "@lucide/svelte/icons/info";
  import { cubicOut } from "svelte/easing";
  import { prefersReducedMotion } from "svelte/motion";
  import { scale } from "svelte/transition";
  import { isDockHidden } from "@/app/state/dock.svelte";
  import { time } from "@/app/state/time.svelte";
  import {
    formatByteSize,
    formatDate,
    formatRelativeDate,
    formatShortDate,
  } from "@/lib/formatting";
  import { getByteSize } from "@/lib/stats";
  import type { Note } from "@/shared/note";

  interface Props {
    note: Note;
  }

  let { note }: Props = $props();

  const id = $props.id();
  const panelId = `${id}-panel`;

  const dates = $derived([
    {
      label: "Edited",
      timestamp: note.updatedAt,
      text: formatRelativeDate(note.updatedAt, time.now),
    },
    {
      label: "Created",
      timestamp: note.createdAt,
      text: formatShortDate(note.createdAt),
    },
  ]);

  let open = $state(false);
  let root: HTMLDivElement;

  $effect(() => {
    if (isDockHidden()) open = false;
  });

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

<!-- On phones, there's only room for the panel in the middle of the dock -->
<div bind:this={root} id="note-info" class="shrink-0 sm:relative" {onfocusout}>
  <button
    type="button"
    class={[
      "flex h-10 w-8 cursor-pointer items-center justify-center rounded-xl transition-colors hover:bg-surface-hover hover:text-icon-hover",
      open ? "bg-surface-hover text-icon-hover" : "text-icon",
    ]}
    title="Note info"
    aria-label="Note info"
    aria-expanded={open}
    aria-controls={open ? panelId : undefined}
    onclick={() => (open = !open)}
  >
    <Info size={16} />
  </button>

  {#if open}
    <dl
      id={panelId}
      class="absolute bottom-full left-1/2 z-10 mb-2 grid w-max origin-bottom -translate-x-1/2 grid-cols-[auto_auto] gap-x-7 gap-y-1.5 rounded-2xl border border-default bg-surface px-4.5 py-3.5 text-sm shadow-md sm:mb-3.25"
      in:scale={{
        start: 0.975,
        opacity: 1,
        duration: duration(),
        easing: cubicOut,
      }}
    >
      {#each dates as { label, timestamp, text } (label)}
        <dt class="text-tertiary">{label}</dt>
        <dd class="text-right text-primary">
          <time
            datetime={new Date(timestamp).toISOString()}
            title={formatDate(timestamp)}>{text}</time
          >
        </dd>
      {/each}
      <dt class="text-tertiary">Size</dt>
      <dd class="text-right text-primary">
        {formatByteSize(getByteSize(note.content))}
      </dd>
    </dl>
  {/if}
</div>
