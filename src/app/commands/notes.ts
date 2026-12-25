import type { Note } from "@/shared/note";
import { notekeeper } from "../notekeeper.svelte";
import { requestFocusContent, requestFocusTitle } from "../state/editor.svelte";
import { finePointer } from "../state/layout.svelte";
import { setNotesPanelOpen, notesPanelState } from "../state/panel.svelte";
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

  // It closes itself when it loses focus, but it might not have had it
  setNotesPanelOpen(false);
  requestFocusTitle();
}

export async function openNote(note: Note) {
  const alreadyOpen = notekeeper.activeNote?.id === note.id;
  if (!alreadyOpen && (await settleEdits()))
    await notekeeper.selectNote(note.id);

  // The note list had focus and is about to go, so the note takes it
  if (notesPanelState.open) {
    setNotesPanelOpen(false);
    if (finePointer.current) requestFocusContent();
  }
}

export async function closeActiveNote() {
  if (!(await settleEdits())) return;
  await notekeeper.closeActiveNote();
}
