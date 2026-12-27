<script lang="ts">
  import { getMarkdownRenderer } from "@/app/state/markdown.svelte";

  interface Props {
    content: string;
  }

  let { content }: Props = $props();

  const renderMarkdown = $derived(getMarkdownRenderer());
</script>

{#if renderMarkdown}
  <div class="markdown">{@html renderMarkdown(content)}</div>
{:else}
  <!-- Printing doesn't wait for the renderer to load -->
  <div class="plain">{content}</div>
{/if}

<style>
  .markdown {
    overflow-wrap: break-word;
  }

  .plain {
    white-space: pre-wrap;
  }

  .markdown :global {
    :where(p, ul, ol, blockquote, pre, table, hr) {
      margin-block: 0.8em;
    }

    :where(h1, h2, h3, h4, h5, h6) {
      margin-block: 1.4em 0.5em;
      font-weight: 600;
      line-height: 1.3;
      break-after: avoid;
    }

    h1 {
      font-size: 1.4em;
    }

    h2 {
      font-size: 1.2em;
    }

    h3 {
      font-size: 1.05em;
    }

    :where(h5, h6) {
      color: var(--text-color-secondary);
    }

    :where(ul, ol) {
      padding-inline-start: 1.5em;
    }

    ul {
      list-style: disc;
    }

    ol {
      list-style: decimal;
    }

    li::marker {
      color: var(--text-color-tertiary);
    }

    :where(li) > :where(ul, ol) {
      margin-block: 0;
    }

    li:has(> input[type="checkbox"], > p > input[type="checkbox"]) {
      list-style: none;
    }

    li input[type="checkbox"] {
      width: 0.8em;
      height: 0.8em;
      margin-inline: -1.3em 0.5em;
      accent-color: var(--text-color-secondary);
    }

    a {
      text-decoration: underline;
      text-decoration-color: var(--text-color-tertiary);
      text-underline-offset: 2px;
    }

    a:hover {
      text-decoration-color: currentColor;
    }

    blockquote {
      padding-inline-start: 1em;
      border-inline-start: 3px solid var(--border-color-default);
    }

    :where(code, pre) {
      font-family: var(--font-mono);
      background: var(--background-color-surface);
    }

    code {
      padding: 0.1em 0.3em;
      border-radius: 0.25rem;
      font-size: 0.85em;
    }

    pre {
      padding: 0.75em 1em;
      overflow-x: auto;
      border: 1px solid var(--border-color-default);
      border-radius: 0.5rem;
      line-height: 1.5;
    }

    pre code {
      padding: 0;
    }

    /* A block, so that wide tables scroll on their own */
    table {
      display: block;
      width: fit-content;
      max-width: 100%;
      overflow-x: auto;
    }

    :where(th, td) {
      padding: 0.25em 0.75em;
      border: 1px solid var(--border-color-default);
    }

    :where(th) {
      font-weight: 600;
    }

    :where(th:not([align])) {
      text-align: start;
    }

    hr {
      border-color: var(--border-color-default);
    }

    img {
      display: inline-block;
      border-radius: 0.5rem;
    }
  }

  .markdown > :global(:first-child) {
    margin-top: 0;
  }

  .markdown > :global(:last-child) {
    margin-bottom: 0;
  }

  @media print {
    .markdown :global(pre) {
      white-space: pre-wrap;
    }

    /* Paper doesn't scroll, and scrolling cuts off the outer border */
    .markdown :global(table) {
      display: table;
    }

    .markdown :global(:is(pre, blockquote, tr, img)) {
      break-inside: avoid;
    }
  }
</style>
