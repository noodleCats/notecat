<script lang="ts">
  import { onDestroy, onMount, tick, untrack } from "svelte";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { isDockHidden, setScrollingDown } from "@/app/state/dock.svelte";
  import {
    editorState,
    resetEditorSelection,
    clearFocusRequest,
    getScrollPosition,
    saveScrollPosition,
    updateEditorSelection,
    updateTextareaFocused,
  } from "@/app/state/editor.svelte";
  import { createScrollDirection } from "@/lib/scroll";
  import type { Note } from "@/shared/note";
  import Markdown from "./Markdown.svelte";

  interface Props {
    note: Note;
  }

  let { note }: Props = $props();

  const noteId = $derived(note.id);

  let editor: HTMLDivElement;
  let titleInput: HTMLTextAreaElement;
  let textarea: HTMLTextAreaElement;
  let contentField: HTMLDivElement;
  let preview = $state<HTMLDivElement>();
  let previousFont = editorState.font;
  let wasPreviewing = editorState.previewing;

  const scrollDirection = createScrollDirection();

  function resizeTitle() {
    titleInput.style.height = "0px";
    const border = titleInput.offsetHeight - titleInput.clientHeight;
    titleInput.style.height = `${titleInput.scrollHeight + border}px`;
  }

  function resizeTextarea() {
    // The preview hides the textarea, which leaves no height to measure
    if (!textarea || textarea.hidden) return;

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
    (preview ?? textarea).focus();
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

  function onscroll() {
    saveScrollPosition(noteId, editor.scrollTop);
    setScrollingDown(
      scrollDirection.update(
        editor.scrollTop,
        editor.scrollHeight - editor.clientHeight,
      ),
    );
  }

  /** Call this after changing the scroll position from code */
  function resetScrollDirection() {
    scrollDirection.reset(editor.scrollTop);
    setScrollingDown(false);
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
    setScrollingDown(false);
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
      resetScrollDirection();
    });
  });

  $effect.pre(() => {
    if (
      previousFont === editorState.font &&
      wasPreviewing === editorState.previewing
    )
      return;
    previousFont = editorState.font;
    wasPreviewing = editorState.previewing;

    if (!editor) return;

    const maxScroll = editor.scrollHeight - editor.clientHeight;
    const progress = maxScroll > 0 ? editor.scrollTop / maxScroll : 0;

    void tick().then(() => {
      resizeFields(progress);
      resetScrollDirection();
    });
  });

  $effect(() => {
    const request = editorState.focusRequest;
    if (request === null) return;

    if (request === "title") {
      titleInput.focus();
      titleInput.select();
    } else {
      (preview ?? textarea).focus({ preventScroll: true });
    }
    clearFocusRequest();
  });
</script>

<div
  bind:this={editor}
  id="editor"
  class="flex flex-1 scroll-pb-28 flex-col items-center overflow-y-scroll px-8 max-sm:px-4"
  {onscroll}
>
  <div
    class={[
      "flex min-h-full w-full max-w-3xl shrink-0 flex-col bg-base text-primary",
      editorState.font === "monospace" && "font-mono",
    ]}
  >
    <textarea
      bind:this={titleInput}
      rows="1"
      id="title-input"
      class={[
        "block w-full shrink-0 resize-none overflow-hidden pt-12 font-semibold wrap-break-word outline-none",
        "selection:bg-inverse selection:text-inverse placeholder:text-secondary max-sm:pt-6",
        // The preview title matches the size of an h1 in Markdown.svelte
        editorState.previewing
          ? "text-[1.75rem]/[1.3] max-sm:text-[1.575rem]/[1.3]"
          : "border-b border-default pb-2 text-2xl",
      ]}
      value={note.title}
      oninput={ontitleinput}
      onbeforeinput={ontitlebeforeinput}
      enterkeyhint="next"
      spellcheck={editorState.spellcheck}
      placeholder="Title"></textarea>

    <div
      bind:this={contentField}
      class={[
        "flex-1 text-xl/8 max-sm:text-lg/7",
        editorState.previewing ? "mt-3.5" : "mt-4",
      ]}
    >
      {#if editorState.previewing}
        <!-- Focusable so it can be scrolled with the keyboard -->
        <div
          bind:this={preview}
          id="markdown-preview"
          role="region"
          aria-label="Markdown preview"
          tabindex="-1"
          class="pb-[50vh] outline-none selection:bg-inverse selection:text-inverse"
        >
          {#if note.content.trim()}
            <Markdown content={note.content} />
          {:else}
            <p class="text-secondary">Nothing to preview</p>
          {/if}
        </div>
      {/if}

      <!-- Hidden instead of removed in the preview, to keep the undo history -->
      <textarea
        bind:this={textarea}
        hidden={editorState.previewing}
        class={[
          "block w-full resize-none overflow-hidden pb-[50vh] wrap-break-word whitespace-pre-wrap outline-none",
          "selection:bg-inverse selection:text-inverse placeholder:text-secondary",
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

  <!-- Keeps the counts below the dock readable. In here rather than in the dock,
  so that it doesn't cover the scrollbar -->
  <div
    class={[
      "pointer-events-none sticky bottom-0 -mt-24 h-24 w-full shrink-0 bg-linear-to-t from-(--background-color-base) from-35% to-transparent transition-opacity",
      isDockHidden() && "opacity-0",
    ]}
  ></div>
</div>
