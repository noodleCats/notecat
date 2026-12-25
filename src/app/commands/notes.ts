import type { Note } from "@/shared/note";
import { notekeeper } from "../notekeeper.svelte";
import { requestFocusTitle } from "../state/editor.svelte";
import { setSidebarOverlayOpen } from "../state/sidebar.svelte";
import { settleEdits } from "./edits";
import { showError } from "./shared";

export async function createNoteAndFocus() {
  if (!(await settleEdits())) return;

  const result = await notekeeper.createNote();
  if (result.isErr()) {
    await showError(
      "Couldn't create note",
      "Failed to create note. Please try again.",
    );
    return;
  }

  requestFocusTitle();
}

export async function openNote(note: Note) {
  const alreadyOpen = notekeeper.activeNote?.id === note.id;
  if (!alreadyOpen && (await settleEdits()))
    await notekeeper.selectNote(note.id);

  // The sidebar only closes itself when the active note changes, which it
  // doesn't if this note was already open
  setSidebarOverlayOpen(false);
}

export async function closeActiveNote() {
  if (!(await settleEdits())) return;
  await notekeeper.closeActiveNote();
}
