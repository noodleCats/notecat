import { downloadFile } from "@/lib/file";
import {
  formatFilenameDate,
  sanitizeFilenamePart,
  uniqueFilenames,
} from "@/lib/filename";
import { notekeeper } from "../notekeeper.svelte";
import { showError } from "./shared";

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
