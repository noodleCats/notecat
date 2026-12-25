import { notekeeper } from "../notekeeper.svelte";
import { openDialog } from "../state/dialog.svelte";
import { updateState } from "../state/update.svelte";
import { exportActiveNoteAsText } from "./export";
import { noteName } from "./shared";
import Modal from "@/components/dialogs/Modal.svelte";

/**
 * Saves pending edits before the active note is left. If they can't be saved,
 * asks what to do with them, rather than silently staying on the note.
 * Resolves to whether the note can be left
 */
export async function settleEdits(): Promise<boolean> {
  const result = await notekeeper.saveActiveNote();
  const note = notekeeper.activeNote;
  if (result.isOk() || note === null) return true;

  const choice = await openDialog(Modal, {
    title: "Couldn't save your edits",
    content: `Your latest edits to ${noteName(note)} aren't stored yet, possibly because storage is full. Leaving the note now would lose them.`,
    buttons: [
      { id: "discard", label: "Discard", variant: "danger" },
      { id: "export", label: "Export copy" },
      { id: "keep", label: "Keep editing" },
    ],
  });

  if (choice === "discard") {
    await notekeeper.discardEdits();
    return true;
  }
  if (choice === "export") {
    await exportActiveNoteAsText();
    return settleEdits();
  }
  return false;
}

export async function saveAndUpdate() {
  if (await settleEdits()) updateState.apply?.();
}
