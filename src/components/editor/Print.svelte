<script lang="ts">
  import { flushSync } from "svelte";
  import type { Note } from "@/shared/note";
  import Markdown from "./Markdown.svelte";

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
    <div class="print-content">
      <Markdown content={note.content} />
    </div>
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

    .print {
      /* Checkboxes would otherwise print dark in the dark theme */
      color-scheme: light;

      --text-color-secondary: #333;
      --text-color-tertiary: #555;
      --background-color-surface: #f5f5f5;
      --border-color-default: #ccc;

      display: block;
      max-width: 44rem;
      margin: 0;
      color: #000;
      background: #fff;
    }

    .print h1 {
      margin: 0 0 12pt;
      font-size: 20pt;
      font-weight: 600;
      line-height: 1.2;
    }

    .print-content {
      font-size: 12pt;
      line-height: 1.5;
      overflow-wrap: break-word;
    }
  }
</style>
