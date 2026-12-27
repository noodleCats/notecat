import type { SearchMatch } from "@/lib/search";
import { isPinned, type Note } from "@/shared/note";
import { notekeeper } from "../notekeeper.svelte";
import {
  requestFocusContent,
  requestFocusTitle,
  requestReveal,
  setPreviewing,
} from "../state/editor.svelte";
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
  // There's nothing to preview in a new note, only to write
  setPreviewing(false);
  requestFocusTitle();
}

/** Scrolls to the search result if a `match` is given */
export async function openNote(note: Note, match?: SearchMatch) {
  const alreadyOpen = notekeeper.activeNote?.id === note.id;
  if (!alreadyOpen && (await settleEdits()))
    await notekeeper.selectNote(note.id);

  if (match?.openAt && notekeeper.activeNote?.id === note.id) {
    // The match is a position in the original text, not in the preview
    setPreviewing(false);
    requestReveal(match.openAt);
  }

  // The note list had focus and is about to go, so the note takes it
  if (notesPanelState.open) {
    setNotesPanelOpen(false);
    if (finePointer.current) requestFocusContent();
  }
}

/** Puts the note at `index` among the pinned ones, or unpins it when `null` */
export async function movePin(note: Note, index: number | null) {
  const action = index === null ? "unpin" : isPinned(note) ? "move" : "pin";
  const result = await notekeeper.movePin(note.id, index);

  if (result.isErr())
    void showError(
      `Couldn't ${action} note`,
      `Failed to ${action} note. Please try again.`,
    );
}

export async function togglePin(note: Note) {
  await movePin(note, isPinned(note) ? null : 0);
}

export async function toggleActiveNotePin() {
  const note = notekeeper.activeNote;
  if (note !== null) await togglePin(note);
}

export async function closeActiveNote() {
  if (!(await settleEdits())) return;
  await notekeeper.closeActiveNote();
}
