<script lang="ts">
  import { flushSync } from "svelte";
  import type { Note } from "@/shared/note";

  interface Props {
    note: Note;
  }

  let { note }: Props = $props();

  // Only rendered while printing, so edits don't copy the whole note into a
  // hidden text node on every keystroke. flushSync renders it before the
  // browser lays out the page for printing
  let printing = $state(false);
</script>

<svelte:window
  onbeforeprint={() => flushSync(() => (printing = true))}
  onafterprint={() => (printing = false)}
/>

{#if printing}
  <article class="print">
    {#if note.title}
      <h1>{note.title}</h1>
    {/if}
    <div class="print-content">{note.content}</div>
  </article>
{/if}

<style>
  .print {
    display: none;
  }

  @page {
    margin: 18mm;
  }

  @media print {
    :global(#app) {
      position: static;
      inset: auto;
      display: block;
      width: auto;
      height: auto;
      color: #000;
      background: #fff;
    }

    :global(main) {
      display: block;
    }

    :global(#header),
    :global(#sidebar),
    :global(#resizer),
    :global(#editor),
    :global(#empty) {
      display: none !important;
    }

    .print {
      display: block;
      max-width: 44rem;
      margin: 0;
      color: #000;
      background: #fff;
    }

    .print h1 {
      margin: 0 0 12pt;
      font-size: 20pt;
      line-height: 1.2;
    }

    .print-content {
      font-size: 12pt;
      line-height: 1.5;
      white-space: pre-wrap;
      overflow-wrap: break-word;
    }
  }
</style>
