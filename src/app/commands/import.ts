import { newNote } from "@/shared/note";
import { pickFile } from "@/lib/file";
import { titleFromFilename } from "@/lib/filename";
import { notekeeper } from "../notekeeper.svelte";
import { openDialog } from "../state/dialog.svelte";
import { requestFocusTitle } from "../state/editor.svelte";
import { settleEdits } from "./edits";
import { countNotes, showError } from "./shared";
import Modal from "@/components/dialogs/Modal.svelte";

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
