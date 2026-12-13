<script lang="ts">
  import { onDestroy, onMount, tick, untrack } from "svelte";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import {
    editorState,
    resetEditorSelection,
    clearFocusRequest,
    updateEditorSelection,
    updateTextareaFocused,
  } from "@/app/state/editor.svelte";
  import { time } from "@/app/state/time.svelte";
  import { formatDate, formatRelativeDate } from "@/lib/formatting";
  import { isComposing } from "@/lib/keyboard";
  import type { Note } from "@/shared/note";

  interface Props {
    note: Note;
  }

  let { note }: Props = $props();

  let editor: HTMLDivElement;
  let titleInput: HTMLInputElement;
  let textarea: HTMLTextAreaElement;
  let contentField: HTMLDivElement;
  let previousFont = editorState.font;

  function resizeTextarea(progress?: number) {
    if (!textarea) return;

    const scrollTop = editor.scrollTop;
    textarea.style.height = "0px";

    // clientHeight rounds fractional space up, which can create 1px of overflow
    const minHeight = Math.floor(contentField.getBoundingClientRect().height);
    textarea.style.height = `${Math.max(textarea.scrollHeight, minHeight)}px`;
    editor.scrollTop =
      progress === undefined
        ? scrollTop
        : progress * (editor.scrollHeight - editor.clientHeight);
  }

  function onselectionchange() {
    updateEditorSelection({
      start: textarea.selectionStart,
      end: textarea.selectionEnd,
    });
  }

  onMount(() => {
    const observer = new ResizeObserver(() => resizeTextarea());
    observer.observe(editor);
    return () => observer.disconnect();
  });

  onDestroy(() => {
    resetEditorSelection();
    updateTextareaFocused(false);
  });

  $effect(() => {
    void note;
    untrack(() => resizeTextarea());
  });

  $effect(() => {
    void note.id;
    untrack(() => resetEditorSelection());
  });

  $effect.pre(() => {
    if (previousFont === editorState.font) return;
    previousFont = editorState.font;

    if (!editor) return;

    const maxScroll = editor.scrollHeight - editor.clientHeight;
    const progress = maxScroll > 0 ? editor.scrollTop / maxScroll : 0;

    void tick().then(() => {
      resizeTextarea(progress);
    });
  });

  $effect(() => {
    const request = editorState.focusRequest;
    if (request === null) return;

    if (request === "title") {
      titleInput.focus();
      titleInput.select();
    } else {
      textarea.focus();
    }
    clearFocusRequest();
  });
</script>

<div
  bind:this={editor}
  id="editor"
  class="flex flex-1 flex-col items-center overflow-y-scroll px-8 max-sm:px-4"
>
  <div
    class={[
      "flex min-h-full w-full max-w-3xl flex-col bg-bg text-text",
      editorState.font === "monospace" && "font-mono",
    ]}
  >
    <input
      bind:this={titleInput}
      type="text"
      id="title-input"
      class="w-full shrink-0 border-b border-border pt-8 pb-2 text-2xl font-semibold max-sm:pt-5"
      value={note.title}
      oninput={(event) =>
        notekeeper.updateActiveNote("title", event.currentTarget.value)}
      onkeydown={(event) => {
        if (event.key === "Enter" && !isComposing(event)) {
          event.preventDefault();
          textarea.focus();
        }
      }}
      placeholder="Title"
    />

    <div
      class="mt-2 mb-4 flex shrink-0 flex-wrap gap-x-4 gap-y-1 font-sans text-sm"
    >
      <time
        datetime={new Date(note.createdAt).toISOString()}
        title={formatDate(note.createdAt)}
        class="text-text-secondary transition hover:text-text"
      >
        Created {formatRelativeDate(note.createdAt, time.now)}
      </time>
      <time
        datetime={new Date(note.updatedAt).toISOString()}
        title={formatDate(note.updatedAt)}
        class="text-text-secondary transition hover:text-text"
      >
        Updated {formatRelativeDate(note.updatedAt, time.now)}
      </time>
    </div>

    <div bind:this={contentField} class="flex-1 text-xl/8 max-sm:text-lg/7">
      <textarea
        bind:this={textarea}
        {onselectionchange}
        onfocus={() => updateTextareaFocused(true)}
        onblur={() => updateTextareaFocused(false)}
        id="textarea"
        value={note.content}
        oninput={(event) => {
          notekeeper.updateActiveNote("content", event.currentTarget.value);
          resizeTextarea();
        }}
        spellcheck="false"
        placeholder="Write your notes here..."></textarea>
    </div>
  </div>
</div>

<style>
  #title-input,
  #textarea {
    outline: none;

    &::placeholder {
      color: var(--color-text-secondary);
    }

    &::selection {
      color: var(--color-bg);
      background-color: var(--color-text);
    }
  }

  #textarea {
    display: block;
    width: 100%;
    resize: none;
    overflow: hidden;
    padding: 0 0 50vh;
    white-space: pre-wrap;
    overflow-wrap: break-word;
  }
</style>
