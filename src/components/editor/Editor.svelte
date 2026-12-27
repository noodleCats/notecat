<script lang="ts">
  import { onDestroy, onMount, tick, untrack } from "svelte";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { isDockHidden, setScrollingDown } from "@/app/state/dock.svelte";
  import { finePointer } from "@/app/state/layout.svelte";
  import {
    editorState,
    resetEditorSelection,
    clearFocusRequest,
    clearRevealRequest,
    getScrollPosition,
    saveScrollPosition,
    updateEditorSelection,
    updateTextareaFocused,
  } from "@/app/state/editor.svelte";
  import { createScrollDirection } from "@/lib/scroll";
  import type { TextRange } from "@/lib/search";
  import { getTextRects } from "@/lib/textarea";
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

  /** The highlighted search match, until it fades out */
  let revealed = $state.raw<TextRange | null>(null);
  let revealedRects = $state.raw<DOMRect[]>([]);

  function resizeTitle() {
    titleInput.style.height = "0px";
    const border = titleInput.offsetHeight - titleInput.clientHeight;
    titleInput.style.height = `${titleInput.scrollHeight + border}px`;
  }

  function resizeTextarea() {
    // The preview sets the field's height instead. Leaving it calls this again
    if (!textarea || editorState.previewing) return;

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

    if (revealed) revealedRects = getTextRects(textarea, revealed);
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

  function reveal(range: TextRange) {
    if (!textarea) return;

    revealed = range;
    revealedRects = getTextRects(textarea, range);

    // Moving the caret focuses the textarea in some browsers, which would open
    // the keyboard on a touchscreen
    if (finePointer.current) textarea.setSelectionRange(range.end, range.end);

    const textareaTop =
      textarea.getBoundingClientRect().top - editor.getBoundingClientRect().top;
    const matchTop = revealedRects[0]?.top ?? 0;
    editor.scrollTop += textareaTop + matchTop - editor.clientHeight / 3;
  }

  function onscroll() {
    // A last scroll event can arrive after the editor has closed
    if (!editor) return;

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

  // Otherwise, the highlight would stay behind and cover the wrong text
  $effect(() => {
    void noteId;
    void note.content;
    revealed = null;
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

  // When leaving the preview, the effect above resizes the textarea and restores
  // the scroll position after a tick. This waits for that, or the scroll to the
  // match would be undone
  $effect(() => {
    const range = editorState.revealRequest;
    if (range === null) return;

    clearRevealRequest();
    void tick().then(() => reveal(range));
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
        "relative isolate flex-1 text-xl/8 max-sm:text-lg/7",
        editorState.previewing ? "mt-3.5" : "mt-4",
      ]}
    >
      <!-- Textareas can't highlight part of their text, so this goes behind it -->
      {#key revealed}
        {#if revealed && !editorState.previewing}
          <div
            class="revealed pointer-events-none absolute inset-0 -z-10"
            aria-hidden="true"
            onanimationend={() => (revealed = null)}
          >
            {#each revealedRects as { x, y, width, height }}
              <div
                class="absolute rounded-xs bg-highlight"
                style:left="{x}px"
                style:top="{y}px"
                style:width="{width}px"
                style:height="{height}px"
              ></div>
            {/each}
          </div>
        {/if}
      {/key}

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

      <!-- Only made invisible in the preview, to keep the undo history. Firefox
      clears it on changes that rebuild the textarea's layout, like
      `display: none` or `overflow: hidden` on a parent -->
      <div class={[editorState.previewing && "invisible h-0 overflow-clip"]}>
        <textarea
          bind:this={textarea}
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

<style>
  .revealed {
    animation: reveal 2.5s forwards;
  }

  @keyframes reveal {
    0%,
    80% {
      opacity: 1;
    }
    100% {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .revealed {
      animation-timing-function: step-end;
    }
  }
</style>
