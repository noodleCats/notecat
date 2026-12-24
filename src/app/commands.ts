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
  editorState,
  requestFocusContent,
  requestFocusTitle,
  setByteSizeShown,
  toggleEditorFont,
  toggleEditorSpellcheck,
} from "./state/editor.svelte";
import { narrowLayout } from "./state/layout.svelte";
import {
  setSidebarOverlayOpen,
  toggleSidebarVisibility,
} from "./state/sidebar.svelte";
import { updateState } from "./state/update.svelte";
import Modal from "@/components/dialogs/Modal.svelte";
import QuickSwitcher from "@/components/dialogs/QuickSwitcher.svelte";
import About from "@/components/dialogs/About.svelte";
import KeyboardShortcuts from "@/components/dialogs/KeyboardShortcuts.svelte";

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

/**
 * Saves pending edits before the active note is left. If they can't be saved,
 * asks what to do with them, rather than silently staying on the note.
 * Resolves to whether the note can be left
 */
async function settleEdits(): Promise<boolean> {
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

export async function exportActiveNoteAsText() {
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

function countNotes(count: number): string {
  return count === 1 ? "1 note" : `${count} notes`;
}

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

/** Leaves out the trash, unlike `backUpAllNotes` */
export async function exportAllNotesAsZip() {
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

export async function importNotes() {
  const file = await pickFile("text/plain,.txt,application/zip,.zip");
  if (file === null) return;

  await (isZipFile(file) ? importZipFile(file) : importTextFile(file));
}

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

  if (!(await settleEdits())) return;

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

export async function saveAndUpdate() {
  if (await settleEdits()) updateState.apply?.();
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
