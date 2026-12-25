import { type Note, isNoteArray } from "@/shared/note";
import { downloadFile, pickFile } from "@/lib/file";
import { formatFilenameDate } from "@/lib/filename";
import { notekeeper } from "../notekeeper.svelte";
import { openDialog } from "../state/dialog.svelte";
import { countNotes, showError } from "./shared";
import Modal from "@/components/dialogs/Modal.svelte";

export async function backUpAllNotes() {
  const file = new Blob([JSON.stringify(notekeeper.allNotes, null, 2)], {
    type: "application/json;charset=utf-8",
  });

  downloadFile(file, `notecat-backup-${formatFilenameDate(new Date())}.json`);
}

async function confirmRestoreBackup(notes: Note[], fileName: string) {
  const choice = await openDialog(Modal, {
    title: "Restore from backup?",
    content: `Restore ${countNotes(notes.length)} from '${fileName}'? They will be merged with your existing notes. If a note is in both, the most recently changed version is kept.`,
    buttons: [
      { id: "cancel", label: "Cancel" },
      { id: "restore", label: "Restore" },
    ],
  });

  if (choice !== "restore") return;

  const result = await notekeeper.mergeNotes(notes);
  if (result.isErr())
    await showError(
      "Restore failed",
      "Failed to restore notes. Please try again.",
    );
}

export async function restoreFromBackup() {
  const file = await pickFile("application/json,.json");
  if (file === null) return;

  let contents: string;
  try {
    contents = await file.text();
  } catch (error) {
    console.error("Failed to read file:", error);
    await showError("Restore failed", "The selected file could not be read.");
    return;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(contents);
  } catch (error) {
    console.error("Failed to parse backup:", error);
    await showError("Restore failed", "The selected file is not valid JSON.");
    return;
  }

  if (!isNoteArray(parsed)) {
    await showError(
      "Restore failed",
      "The selected file is not a valid Notecat backup.",
    );
    return;
  }

  await confirmRestoreBackup(parsed, file.name);
}
