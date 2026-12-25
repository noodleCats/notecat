import type { Note } from "@/shared/note";
import { notekeeper } from "../notekeeper.svelte";
import { openDialog } from "../state/dialog.svelte";
import { settleEdits } from "./edits";
import { noteName, showError } from "./shared";
import Modal from "@/components/dialogs/Modal.svelte";

export async function trashActiveNote() {
  const note = notekeeper.activeNote;
  if (note === null) return;

  await trashNote(note);
}

// Trashing is reversible, so it doesn't ask for confirmation
export async function trashNote(note: Note) {
  const isActive = notekeeper.activeNote?.id === note.id;
  if (isActive && !(await settleEdits())) return;

  const result = await notekeeper.trashNote(note.id);
  if (result.isErr())
    await showError(
      "Couldn't move to trash",
      "Failed to move note to trash. Please try again.",
    );
}

export async function restoreNote(note: Note) {
  const result = await notekeeper.restoreNote(note.id);
  if (result.isErr())
    await showError(
      "Restore failed",
      "Failed to restore note. Please try again.",
    );
}

export async function requestDeleteNote(note: Note) {
  const choice = await openDialog(Modal, {
    title: "Delete note forever?",
    content: `${noteName(note)} will be permanently deleted. This action cannot be undone.`,
    buttons: [
      { id: "cancel", label: "Cancel" },
      { id: "delete", label: "Delete forever", variant: "danger" },
    ],
  });
  if (choice !== "delete") return;

  const result = await notekeeper.deleteNote(note.id);
  if (result.isErr())
    await showError(
      "Deletion failed",
      "Failed to delete note. Please try again.",
    );
}

export async function requestEmptyTrash() {
  // Snapshot what the dialog describes, so only those notes get deleted
  const noteIds = notekeeper.trash.map(({ id }) => id);
  const count = noteIds.length;
  if (count === 0) return;

  const choice = await openDialog(Modal, {
    title: "Empty trash?",
    content: `${count === 1 ? "1 note" : `${count} notes`} will be permanently deleted. This action cannot be undone.`,
    buttons: [
      { id: "cancel", label: "Cancel" },
      { id: "empty", label: "Empty trash", variant: "danger" },
    ],
  });
  if (choice !== "empty") return;

  const result = await notekeeper.emptyTrash(noteIds);
  if (result.isErr())
    await showError(
      "Couldn't empty trash",
      "Failed to empty trash. Please try again.",
    );
}
