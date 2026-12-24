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
  import type { Note } from "@/shared/note";
  import RelativeTime from "@/components/ui/RelativeTime.svelte";

  interface Props {
    note: Note;
  }

  let { note }: Props = $props();

  const noteId = $derived(note.id);

  let editor: HTMLDivElement;
  let titleInput: HTMLTextAreaElement;
  let textarea: HTMLTextAreaElement;
  let contentField: HTMLDivElement;
  let previousFont = editorState.font;

  function resizeTitle() {
    titleInput.style.height = "0px";
    const border = titleInput.offsetHeight - titleInput.clientHeight;
    titleInput.style.height = `${titleInput.scrollHeight + border}px`;
  }

  function resizeTextarea() {
    if (!textarea) return;

    const scrollTop = editor.scrollTop;
    textarea.style.height = "0px";

    // clientHeight rounds fractional space up, which can create 1px of overflow
    const minHeight = Math.floor(contentField.getBoundingClientRect().height);
    textarea.style.height = `${Math.max(textarea.scrollHeight, minHeight)}px`;
    editor.scrollTop = scrollTop;
  }

  function resizeFields(progress?: number) {
    if (!textarea) return;

    const scrollTop = editor.scrollTop;
    resizeTitle();
    resizeTextarea();

    editor.scrollTop =
      progress === undefined
        ? scrollTop
        : progress * (editor.scrollHeight - editor.clientHeight);
  }

  // The title is a textarea so that it wraps, but it's still a single line.
  // Enter is caught here rather than on keydown, as phone keyboards don't
  // always say which key was pressed
  function ontitlebeforeinput(event: InputEvent) {
    if (
      event.inputType !== "insertLineBreak" &&
      event.inputType !== "insertParagraph"
    )
      return;
    event.preventDefault();
    textarea.focus();
  }

  function ontitleinput() {
    // Line breaks can still be pasted in
    if (titleInput.value.includes("\n")) {
      const { selectionStart, selectionEnd } = titleInput;
      titleInput.value = titleInput.value.replaceAll("\n", " ");
      titleInput.setSelectionRange(selectionStart, selectionEnd);
    }
    notekeeper.updateActiveNote("title", titleInput.value);
    resizeFields();
  }

  function onselectionchange() {
    if (!textarea) return;

    updateEditorSelection({
      start: textarea.selectionStart,
      end: textarea.selectionEnd,
    });
  }

  onMount(() => {
    const observer = new ResizeObserver(() => resizeFields());
    observer.observe(editor);
    return () => observer.disconnect();
  });

  onDestroy(() => {
    resetEditorSelection();
    updateTextareaFocused(false);
  });

  $effect(() => {
    void note;
    untrack(() => resizeFields());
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
      resizeFields(progress);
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
    <textarea
      bind:this={titleInput}
      rows="1"
      id="title-input"
      class={[
        "block w-full shrink-0 resize-none overflow-hidden border-b border-border pt-8 pb-2 text-2xl font-semibold wrap-break-word outline-none",
        "selection:bg-text selection:text-bg placeholder:text-text-secondary max-sm:pt-5",
      ]}
      value={note.title}
      oninput={ontitleinput}
      onbeforeinput={ontitlebeforeinput}
      enterkeyhint="next"
      spellcheck={editorState.spellcheck}
      placeholder="Title"></textarea>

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
