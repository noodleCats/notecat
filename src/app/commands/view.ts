import { notekeeper } from "../notekeeper.svelte";
import { openDialog } from "../state/dialog.svelte";
import {
  editorState,
  requestFocusContent,
  setByteSizeShown,
  toggleEditorFont,
  toggleEditorSpellcheck,
} from "../state/editor.svelte";
import { narrowLayout } from "../state/layout.svelte";
import {
  setSidebarOverlayOpen,
  toggleSidebarVisibility,
} from "../state/sidebar.svelte";
import { openNote } from "./notes";
import QuickSwitcher from "@/components/dialogs/QuickSwitcher.svelte";
import About from "@/components/dialogs/About.svelte";
import KeyboardShortcuts from "@/components/dialogs/KeyboardShortcuts.svelte";

export function toggleSidebar() {
  toggleSidebarVisibility();
}

export async function openQuickSwitcher() {
  const note = await openDialog(QuickSwitcher, {});
  if (note === null) return;

  await openNote(note);
  // Picking a note is for writing in it
  if (notekeeper.activeNote?.id === note.id) requestFocusContent();
}

/** Where Escape ends up once nothing else wants it */
export function returnToNote() {
  if (narrowLayout.current) setSidebarOverlayOpen(false);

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

export function toggleByteSize() {
  setByteSizeShown(!editorState.byteSizeShown);
}

export function openKeyboardShortcuts() {
  void openDialog(KeyboardShortcuts, {});
}

export function openAbout() {
  void openDialog(About, {});
}
