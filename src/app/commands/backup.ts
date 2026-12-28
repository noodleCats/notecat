import { type Note, isNoteArray } from "@/shared/note";
import { downloadFile, pickFile } from "@/lib/file";
import { formatFilenameDate } from "@/lib/filename";
import { notekeeper } from "../notekeeper.svelte";
import { openDialog } from "../state/dialog.svelte";
import { settleEdits } from "./edits";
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
    content: `'${fileName}' has ${countNotes(notes.length)}. Merge with your existing notes, or replace them?`,
    buttons: [
      { id: "cancel", label: "Cancel" },
      { id: "replace", label: "Replace", variant: "danger" },
      { id: "merge", label: "Merge" },
    ],
  });

  if (choice === "merge") await mergeBackup(notes);
  else if (choice === "replace") await requestReplaceNotes(notes);
}

async function mergeBackup(notes: Note[]) {
  const result = await notekeeper.mergeNotes(notes);
  if (result.isErr()) await showRestoreError();
}

async function requestReplaceNotes(notes: Note[]) {
  const existingCount = notekeeper.allNotes.length;
  if (existingCount > 0) {
    const choice = await openDialog(Modal, {
      title: "Replace all notes?",
      content: `${countNotes(existingCount)} will be permanently deleted, including the trash.`,
      buttons: [
        { id: "cancel", label: "Cancel" },
        { id: "replace", label: "Replace all", variant: "danger" },
      ],
    });
    if (choice !== "replace") return;
  }

  if (!(await settleEdits())) return;

  const result = await notekeeper.replaceNotes(notes);
  if (result.isErr()) await showRestoreError();
}

async function showRestoreError() {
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
