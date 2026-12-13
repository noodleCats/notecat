import { type Note, isNoteArray, newNote } from "@/shared/note";
import {
  formatFilenameDate,
  sanitizeFilenamePart,
  titleFromFilename,
  uniqueFilenames,
} from "@/lib/filename";
import { notekeeper } from "./notekeeper.svelte";
import { openDialog } from "./state/dialog.svelte";
import {
  requestFocusContent,
  requestFocusTitle,
  toggleEditorFont,
} from "./state/editor.svelte";
import { narrowLayout } from "./state/layout.svelte";
import {
  setSidebarOverlayOpen,
  toggleSidebarVisibility,
} from "./state/sidebar.svelte";
import Modal from "@/components/dialogs/Modal.svelte";
import QuickSwitcher from "@/components/dialogs/QuickSwitcher.svelte";
import About from "@/components/dialogs/About.svelte";

function downloadFile(file: Blob, filename: string) {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;
  anchor.click();

  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.style.position = "fixed";
    input.style.left = "-9999px";
    document.body.append(input);

    let settled = false;
    let fallbackId: number | undefined;

    const finalize = (file: File | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(fallbackId);
      window.removeEventListener("focus", onWindowFocus);
      input.remove();
      resolve(file);
    };

    // Not every browser fires `cancel`, but the window regains focus when
    // the dialog closes either way. `change` can land just after that, so
    // give it a moment before treating the dialog as dismissed
    const onWindowFocus = () => {
      fallbackId = window.setTimeout(
        () => finalize(input.files?.[0] ?? null),
        1000,
      );
    };

    input.addEventListener("change", () => finalize(input.files?.[0] ?? null), {
      once: true,
    });
    input.addEventListener("cancel", () => finalize(null), { once: true });
    window.addEventListener("focus", onWindowFocus, { once: true });
    input.click();
  });
}

async function showError(title: string, message: string) {
  await openDialog(Modal, {
    title: title,
    content: message,
    buttons: [{ id: "close", label: "Close" }],
  });
}

export async function createNoteAndFocus() {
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

/**
 * Opens a note and closes the narrow sidebar overlay, even if
 * the note was already open
 */
export async function openNote(note: Note) {
  await notekeeper.selectNote(note.id);
  setSidebarOverlayOpen(false);
}

export async function closeActiveNote() {
  await notekeeper.closeActiveNote();
}

function noteName(note: Note): string {
  return `'${note.title || "Untitled"}'`;
}

export async function trashActiveNote() {
  const note = notekeeper.activeNote;
  if (note === null) return;

  await trashNote(note);
}

// Trashing is reversible, so it doesn't ask for confirmation
export async function trashNote(note: Note) {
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

export async function exportActiveNoteAsText() {
  if (!(await saveBeforeExport("Export failed"))) return;

  const note = notekeeper.activeNote;
  // The menu item for this command is disabled when there is no active note
  // so there's mostly no need for showError
  if (note === null) return;

  const noteText = `${note.content}`;
  const filename = `${sanitizeFilenamePart(note.title)}.txt`;
  downloadFile(
    new Blob([noteText], { type: "text/plain;charset=utf-8" }),
    filename,
  );
}

/** Saves pending edits first, so exports include them */
async function saveBeforeExport(errorTitle: string): Promise<boolean> {
  const saveResult = await notekeeper.saveActiveNote();
  if (saveResult.isErr()) {
    await showError(
      errorTitle,
      "Failed to save current note. Please try again.",
    );
    return false;
  }
  return true;
}

function countNotes(count: number): string {
  return count === 1 ? "1 note" : `${count} notes`;
}

/** Everything, including the trash, in a form that restores losslessly */
export async function backUpAllNotes() {
  if (!(await saveBeforeExport("Backup failed"))) return;

  const file = new Blob([JSON.stringify(notekeeper.allNotes, null, 2)], {
    type: "application/json;charset=utf-8",
  });

  downloadFile(file, `notecat-backup-${formatFilenameDate(new Date())}.json`);
}

async function confirmRestoreBackup(notes: Note[], fileName: string) {
  const choice = await openDialog(Modal, {
    title: "Restore from backup?",
    content: `Restore ${countNotes(notes.length)} from '${fileName}'? This will replace all existing notes, including the trash.`,
    buttons: [
      { id: "cancel", label: "Cancel" },
      { id: "replace", label: "Replace all", variant: "danger" },
    ],
  });

  if (choice !== "replace") return;

  const result = await notekeeper.replaceAllNotes(notes);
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

/** Live notes as plain text files, one per note. The trash is left out */
export async function exportAllNotesAsZip() {
  if (!(await saveBeforeExport("Export failed"))) return;

  const notes = notekeeper.notes;
  if (notes.length === 0) return;

  let archive: Uint8Array;
  try {
    const { createTextZip } = await import("@/lib/zip");
    const filenames = uniqueFilenames(
      notes.map(({ title }) => title),
      ".txt",
    );
    archive = createTextZip(
      notes.map((note, index) => ({
        name: filenames[index],
        content: note.content,
        modifiedAt: note.updatedAt,
      })),
    );
  } catch (error) {
    console.error("Failed to create zip:", error);
    await showError(
      "Export failed",
      "Failed to create the zip file. Please try again.",
    );
    return;
  }

  downloadFile(
    new Blob([archive as Uint8Array<ArrayBuffer>], { type: "application/zip" }),
    `notecat-notes-${formatFilenameDate(new Date())}.zip`,
  );
}

function isZipFile(file: File): boolean {
  // Windows reports zips as `application/x-zip-compressed`
  return /\.zip$/iu.test(file.name) || /zip/u.test(file.type);
}

/** Imports a `.txt` file as a note, or a `.zip` of them as several notes */
export async function importNotes() {
  const file = await pickFile("text/plain,.txt,application/zip,.zip");
  if (file === null) return;

  await (isZipFile(file) ? importZipFile(file) : importTextFile(file));
}

/** Adds each `.txt` file in a zip as a new note, keeping existing ones */
async function importZipFile(file: File) {
  let data: Uint8Array;
  try {
    data = new Uint8Array(await file.arrayBuffer());
  } catch (error) {
    console.error("Failed to read file:", error);
    await showError("Import failed", "The selected file could not be read.");
    return;
  }

  let textFiles: { name: string; content: string }[];
  try {
    const { readTextZip } = await import("@/lib/zip");
    textFiles = readTextZip(data);
  } catch (error) {
    console.error("Failed to read zip:", error);
    await showError(
      "Import failed",
      "The selected file is not a valid zip file.",
    );
    return;
  }

  if (textFiles.length === 0) {
    await showError(
      "Import failed",
      "The selected zip file doesn't contain any .txt files.",
    );
    return;
  }

  const choice = await openDialog(Modal, {
    title: "Import notes?",
    content: `Import ${countNotes(textFiles.length)} from '${file.name}'? They will be added alongside your existing notes.`,
    buttons: [
      { id: "cancel", label: "Cancel" },
      { id: "import", label: "Import" },
    ],
  });
  if (choice !== "import") return;

  const notes = textFiles.map(({ name, content }) =>
    newNote(titleFromFilename(name), content),
  );
  const result = await notekeeper.addNotes(notes);
  if (result.isErr())
    await showError(
      "Import failed",
      "Failed to import notes. Please try again.",
    );
}

async function importTextFile(file: File) {
  let content: string;
  try {
    content = await file.text();
  } catch (error) {
    console.error("Failed to read file:", error);
    await showError("Import failed", "The selected file could not be read.");
    return;
  }

  const result = await notekeeper.createNote(
    titleFromFilename(file.name),
    content,
  );
  if (result.isErr()) {
    await showError(
      "Import failed",
      "The selected file could not be imported.",
    );
    return;
  }

  requestFocusTitle();
}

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

/**
 * Where Escape ends up once nothing else wants it: closes the floating
 * sidebar, and goes back to typing in the open note
 */
export function returnToNote() {
  if (narrowLayout.current) setSidebarOverlayOpen(false);

  if (notekeeper.activeNote !== null) requestFocusContent();
  else if (document.activeElement instanceof HTMLElement)
    document.activeElement.blur();
}

export function toggleMonospace() {
  toggleEditorFont();
}

export function openAbout() {
  void openDialog(About, {});
}
