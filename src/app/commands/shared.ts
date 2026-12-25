import type { Note } from "@/shared/note";
import { openDialog } from "../state/dialog.svelte";
import Modal from "@/components/dialogs/Modal.svelte";

export async function showError(title: string, message: string) {
  await openDialog(Modal, {
    title: title,
    content: message,
    buttons: [{ id: "close", label: "Close" }],
  });
}

export function noteName(note: Note): string {
  return `'${note.title || "Untitled"}'`;
}

export function countNotes(count: number): string {
  return count === 1 ? "1 note" : `${count} notes`;
}
