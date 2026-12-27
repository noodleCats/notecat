import { notekeeper } from "../notekeeper.svelte";
import { openDialog } from "../state/dialog.svelte";
import {
  editorState,
  requestFocusContent,
  setByteSizeShown,
  setPreviewing,
  toggleEditorFont,
  toggleEditorSpellcheck,
} from "../state/editor.svelte";
import { finePointer } from "../state/layout.svelte";
import { loadMarkdownRenderer } from "../state/markdown.svelte";
import { setNotesPanelOpen, notesPanelState } from "../state/panel.svelte";
import { openNote } from "./notes";
import { showError } from "./shared";
import QuickSwitcher from "@/components/dialogs/QuickSwitcher.svelte";
import About from "@/components/dialogs/About.svelte";
import KeyboardShortcuts from "@/components/dialogs/KeyboardShortcuts.svelte";

export function toggleNotesPanel() {
  if (notesPanelState.open) returnToNote();
  else setNotesPanelOpen(true);
}

export async function openQuickSwitcher() {
  const result = await openDialog(QuickSwitcher, {});
  if (result === null) return;

  const { note, match } = result;
  await openNote(note, match);
  // Picking a note is for writing in it
  if (notekeeper.activeNote?.id === note.id) requestFocusContent();
}

/** Where Escape ends up once nothing else wants it */
export function returnToNote() {
  setNotesPanelOpen(false);

  if (notekeeper.activeNote !== null) requestFocusContent();
  else if (document.activeElement instanceof HTMLElement)
    document.activeElement.blur();
}

export function toggleMonospace() {
  toggleEditorFont();
}

export function toggleSpellcheck() {
  toggleEditorSpellcheck();
}

export async function toggleMarkdownPreview() {
  if (notekeeper.activeNote === null) return;

  if (editorState.previewing) {
    setPreviewing(false);
    // Focusing the text field on a touchscreen would open the keyboard
    if (finePointer.current) requestFocusContent();
    return;
  }

  try {
    await loadMarkdownRenderer();
  } catch (error) {
    console.error("Failed to load the Markdown renderer:", error);
    await showError(
      "Couldn't show preview",
      "Failed to load the Markdown preview. Please try again.",
    );
    return;
  }
  setPreviewing(true);
  requestFocusContent();
}

export function toggleByteSize() {
  setByteSizeShown(!editorState.byteSizeShown);
}

export function openKeyboardShortcuts() {
  void openDialog(KeyboardShortcuts, {});
}

export function openAbout() {
  void openDialog(About, {});
}
