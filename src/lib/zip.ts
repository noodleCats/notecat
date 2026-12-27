import { type Zippable, strToU8, unzipSync, zipSync } from "fflate";
import { hasTextExtension } from "./filename";

export interface TextFile {
  name: string;
  content: string;
  /** Last modified time in milliseconds */
  modifiedAt?: number;
}

// Zip entries store DOS timestamps, which only cover 1980 to 2107
// (fflate stops at 2099), so anything outside that is left to default
const MIN_ZIP_TIME_MS = Date.UTC(1980, 0, 2);
const MAX_ZIP_TIME_MS = Date.UTC(2099, 11, 31);

function isZipTime(time: number): boolean {
  return time >= MIN_ZIP_TIME_MS && time <= MAX_ZIP_TIME_MS;
}

/** Packs text files into a zip archive. Names must already be unique */
export function createTextZip(files: TextFile[]): Uint8Array {
  const entries: Zippable = {};
  for (const { name, content, modifiedAt } of files) {
    const mtime =
      modifiedAt !== undefined && isZipTime(modifiedAt)
        ? modifiedAt
        : undefined;
    entries[name] = [strToU8(content), { mtime }];
  }

  return zipSync(entries, { level: 6 });
}

function isTextEntry(path: string): boolean {
  if (path.endsWith("/")) return false;

  // macOS adds metadata files to archives, in `__MACOSX` or starting with `.`
  const segments = path.split(/[/\\]/u);
  if (segments.includes("__MACOSX")) return false;

  const basename = segments.at(-1) ?? "";
  return !basename.startsWith(".") && hasTextExtension(basename);
}

/**
 * Reads the text and Markdown files out of a zip archive, ignoring everything
 * else. Throws if the data isn't a readable zip
 */
export function readTextZip(data: Uint8Array): TextFile[] {
  const entries = unzipSync(data, { filter: ({ name }) => isTextEntry(name) });
  // Strips a byte order mark, like `File.text()` does for single files
  const decoder = new TextDecoder();

  return Object.entries(entries)
    .map(([name, bytes]) => ({ name, content: decoder.decode(bytes) }))
    .toSorted((left, right) =>
      left.name.localeCompare(right.name, undefined, { numeric: true }),
    );
}
