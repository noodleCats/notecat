import { ResultAsync } from "neverthrow";
import { newNote } from "@/shared/note";
import { isTextFile, isZipFile, pickFile } from "@/lib/file";
import { titleFromFilename } from "@/lib/filename";
import { formatCount } from "@/lib/formatting";
import type { TextFile } from "@/lib/zip";
import { notekeeper } from "../notekeeper.svelte";
import { openDialog } from "../state/dialog.svelte";
import { requestFocusTitle } from "../state/editor.svelte";
import { setNotesPanelOpen } from "../state/panel.svelte";
import { settleEdits } from "./edits";
import { countNotes, showError } from "./shared";
import Modal from "@/components/dialogs/Modal.svelte";

export async function importNotes() {
  const file = await pickFile(
    "text/plain,.txt,text/markdown,.md,.markdown,application/zip,.zip",
  );
  if (file === null) return;

  await (isZipFile(file) ? importFiles([file]) : importTextFile(file));
}

export async function importDroppedFiles(files: File[]) {
  const supported = files.filter((file) => isZipFile(file) || isTextFile(file));
  if (supported.length === 0) {
    await showError(
      "Import failed",
      "Only .txt, .md and .zip files can be imported.",
    );
    return;
  }

  await (files.length === 1 && !isZipFile(files[0])
    ? importTextFile(files[0])
    : importFiles(supported, files.length - supported.length));
}

/** Errors are messages to show to the user */
function readFile<T>(
  file: File,
  read: (file: File) => Promise<T>,
): ResultAsync<T, string> {
  return ResultAsync.fromPromise(read(file), (error) => {
    console.error("Failed to read file:", error);
    return `'${file.name}' could not be read.`;
  });
}

function readText(file: File): ResultAsync<string, string> {
  return readFile(file, () => file.text());
}

function readZip(file: File): ResultAsync<TextFile[], string> {
  return readFile(file, () => file.arrayBuffer()).andThen((buffer) =>
    ResultAsync.fromPromise(
      import("@/lib/zip").then(({ readTextZip }) =>
        readTextZip(new Uint8Array(buffer)),
      ),
      (error) => {
        console.error("Failed to read zip:", error);
        return `'${file.name}' is not a valid zip file.`;
      },
    ),
  );
}

/** Adds every text file, including those in zips, once the user confirms */
async function importFiles(files: File[], skippedCount = 0) {
  const contents = await ResultAsync.combine(
    files.map((file) =>
      isZipFile(file)
        ? readZip(file)
        : readText(file).map((content) => [{ name: file.name, content }]),
    ),
  );
  if (contents.isErr()) {
    await showError("Import failed", contents.error);
    return;
  }

  const textFiles = contents.value.flat();
  const source = files.length === 1 ? `'${files[0].name}'` : null;
  if (textFiles.length === 0) {
    await showError(
      "Import failed",
      `${source ?? "The zip files"} ${source ? "doesn't" : "don't"} contain any .txt or .md files.`,
    );
    return;
  }

  const skipped =
    skippedCount > 0
      ? ` ${formatCount(skippedCount, "other file")} will be skipped, since only .txt, .md and .zip files can be imported.`
      : "";
  const choice = await openDialog(Modal, {
    title: "Import notes?",
    content: `Import ${countNotes(textFiles.length)}${source ? ` from ${source}` : ""}? They will be added alongside your existing notes.${skipped}`,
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
  const content = await readText(file);
  if (content.isErr()) {
    await showError("Import failed", content.error);
    return;
  }

  if (!(await settleEdits())) return;

  const result = await notekeeper.createNote(
    titleFromFilename(file.name),
    content.value,
  );
  if (result.isErr()) {
    await showError("Import failed", `'${file.name}' could not be imported.`);
    return;
  }

  // Dropping a file doesn't take focus from the panel, so it wouldn't close
  setNotesPanelOpen(false);
  requestFocusTitle();
}
