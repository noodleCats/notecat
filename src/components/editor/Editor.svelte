<script lang="ts">
  import { onDestroy, onMount, tick, untrack } from "svelte";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import {
    editorState,
    resetEditorSelection,
    clearFocusRequest,
    getScrollPosition,
    saveScrollPosition,
    updateEditorSelection,
    updateTextareaFocused,
  } from "@/app/state/editor.svelte";
  import { isComposing } from "@/lib/keyboard";
  import type { Note } from "@/shared/note";
  import RelativeTime from "@/components/ui/RelativeTime.svelte";

  interface Props {
    note: Note;
  }

  let { note }: Props = $props();

  const noteId = $derived(note.id);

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
    const position = getScrollPosition(noteId);
    untrack(() => {
      resetEditorSelection();
      editor.scrollTop = position;
    });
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
      textarea.focus({ preventScroll: true });
    }
    clearFocusRequest();
  });
</script>

<div
  bind:this={editor}
  id="editor"
  class="flex flex-1 flex-col items-center overflow-y-scroll px-8 max-sm:px-4"
  onscroll={() => saveScrollPosition(noteId, editor.scrollTop)}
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
      class={[
        "w-full shrink-0 border-b border-border pt-8 pb-2 text-2xl font-semibold outline-none",
        "selection:bg-text selection:text-bg placeholder:text-text-secondary max-sm:pt-5",
      ]}
      value={note.title}
      oninput={(event) =>
        notekeeper.updateActiveNote("title", event.currentTarget.value)}
      onkeydown={(event) => {
        if (event.key === "Enter" && !isComposing(event)) {
          event.preventDefault();
          textarea.focus();
        }
      }}
      spellcheck={editorState.spellcheck}
      placeholder="Title"
    />

    <div
      class="mt-2 mb-4 flex shrink-0 flex-wrap gap-x-4 gap-y-1 font-sans text-sm"
    >
      <RelativeTime
        timestamp={note.createdAt}
        label="Created"
        class="text-text-secondary transition hover:text-text"
      />
      <RelativeTime
        timestamp={note.updatedAt}
        label="Updated"
        class="text-text-secondary transition hover:text-text"
      />
    </div>

    <div bind:this={contentField} class="flex-1 text-xl/8 max-sm:text-lg/7">
      <textarea
        bind:this={textarea}
        class={[
          "block w-full resize-none overflow-hidden pb-[50vh] wrap-break-word whitespace-pre-wrap outline-none",
          "selection:bg-text selection:text-bg placeholder:text-text-secondary",
        ]}
        {onselectionchange}
        onfocus={() => updateTextareaFocused(true)}
        onblur={() => updateTextareaFocused(false)}
        id="textarea"
        value={note.content}
        oninput={(event) => {
          notekeeper.updateActiveNote("content", event.currentTarget.value);
          resizeTextarea();
        }}
        spellcheck={editorState.spellcheck}
        placeholder="Write your notes here..."></textarea>
    </div>
  </div>
</div>
