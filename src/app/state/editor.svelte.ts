import { variables } from "@/data/variables";
import type { UUIDv4 } from "@/shared/uuid";

const EDITOR_FONT_STORAGE_KEY = "editor-font";
const DEFAULT_FONT = "system-ui";
const EDITOR_SPELLCHECK_STORAGE_KEY = "editor-spellcheck";
const SCROLL_POSITION_STORAGE_KEY = "scroll-position";
const BYTE_SIZE_STORAGE_KEY = "show-byte-size";

type EditorFont = "system-ui" | "monospace";
type SelectionRange = {
  start: number;
  end: number;
};

function convertToValidFont(value: string | null): EditorFont {
  return value === "system-ui" || value === "monospace" ? value : DEFAULT_FONT;
}

/** Part of the editor to focus once it shows the note, or `null` for none */
type FocusRequest = "title" | "content" | null;

export const editorState = $state({
  focusRequest: null as FocusRequest,
  font: convertToValidFont(variables.local.get(EDITOR_FONT_STORAGE_KEY)),
  spellcheck: variables.local.get(EDITOR_SPELLCHECK_STORAGE_KEY) === "true",
  byteSizeShown: variables.local.get(BYTE_SIZE_STORAGE_KEY) === "true",
  selection: {
    start: -1,
    end: -1,
  },
  textareaFocused: false,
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

export function setEditorFont(font: EditorFont) {
  editorState.font = font;
  variables.local.set(EDITOR_FONT_STORAGE_KEY, font);
}

export function toggleEditorFont() {
  setEditorFont(editorState.font === "system-ui" ? "monospace" : "system-ui");
}

export function setEditorSpellcheck(enabled: boolean) {
  editorState.spellcheck = enabled;
  variables.local.set(EDITOR_SPELLCHECK_STORAGE_KEY, enabled ? "true" : null);
}

export function toggleEditorSpellcheck() {
  setEditorSpellcheck(!editorState.spellcheck);
}

export function getScrollPosition(noteId: UUIDv4): number {
  const key = `${SCROLL_POSITION_STORAGE_KEY}:${noteId}`;
  return Number(variables.session.get(key)) || 0;
}

export function saveScrollPosition(noteId: UUIDv4, position: number) {
  const key = `${SCROLL_POSITION_STORAGE_KEY}:${noteId}`;
  variables.session.set(key, position > 0 ? position.toString() : null);
}

export function setByteSizeShown(shown: boolean) {
  editorState.byteSizeShown = shown;
  variables.local.set(BYTE_SIZE_STORAGE_KEY, shown ? "true" : "false");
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
