import { variables } from "@/data/variables";
import type { TextRange } from "@/lib/search";
import type { UUIDv4 } from "@/shared/uuid";

type EditorFont = "system-ui" | "monospace";
type SelectionRange = {
  start: number;
  end: number;
};

/** Part of the editor to focus once it shows the note, or `null` for none */
type FocusRequest = "title" | "content" | null;

export const editorState = $state({
  focusRequest: null as FocusRequest,
  /** Text to scroll to and highlight once the editor shows the note */
  revealRequest: null as TextRange | null,
  font: variables.editorFont.get(),
  spellcheck: variables.editorSpellcheck.get(),
  byteSizeShown: variables.byteSizeShown.get(),
  selection: {
    start: -1,
    end: -1,
  },
  textareaFocused: false,
  previewing: false,
});

export function requestFocusTitle() {
  editorState.focusRequest = "title";
}

export function requestFocusContent() {
  editorState.focusRequest = "content";
}

export function clearFocusRequest() {
  editorState.focusRequest = null;
}

export function requestReveal(range: TextRange) {
  editorState.revealRequest = range;
}

export function clearRevealRequest() {
  editorState.revealRequest = null;
}

export function setEditorFont(font: EditorFont) {
  editorState.font = font;
  variables.editorFont.set(font);
}

export function toggleEditorFont() {
  setEditorFont(editorState.font === "system-ui" ? "monospace" : "system-ui");
}

export function setEditorSpellcheck(enabled: boolean) {
  editorState.spellcheck = enabled;
  variables.editorSpellcheck.set(enabled);
}

export function toggleEditorSpellcheck() {
  setEditorSpellcheck(!editorState.spellcheck);
}

export function getScrollPosition(noteId: UUIDv4): number {
  return variables.scrollPosition(noteId).get();
}

export function saveScrollPosition(noteId: UUIDv4, position: number) {
  variables.scrollPosition(noteId).set(position);
}

export function setPreviewing(previewing: boolean) {
  editorState.previewing = previewing;
}

export function setByteSizeShown(shown: boolean) {
  editorState.byteSizeShown = shown;
  variables.byteSizeShown.set(shown);
}

export function updateEditorSelection(selection: SelectionRange) {
  editorState.selection = selection;
}

export function resetEditorSelection() {
  editorState.selection = {
    start: -1,
    end: -1,
  };
}

export function updateTextareaFocused(focused: boolean) {
  editorState.textareaFocused = focused;
}
