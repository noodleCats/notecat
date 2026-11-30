const MAX_FILENAME_PART_LENGTH = 64;

/** Turns a note title into something safe to use as a file name */
export function sanitizeFilenamePart(value: string): string {
  const sanitized = Array.from(value.trim())
    .filter((character) => character >= " " && !/[<>:"/\\|?*]/u.test(character))
    .join("")
    .replaceAll(/\s+/gu, " ")
    .slice(0, MAX_FILENAME_PART_LENGTH)
    .trim();

  return sanitized || "untitled";
}

/** Recovers a note title from a `.txt` file name or path */
export function titleFromFilename(filename: string): string {
  const basename = filename.split(/[/\\]/u).at(-1) ?? "";
  const title = basename.replace(/\.txt$/iu, "").trim();
  return title || "Untitled";
}

/**
 * Builds a file name for each title, numbering repeats as `Name (2)`.
 * Comparison ignores case, since most file systems do too
 */
export function uniqueFilenames(titles: string[], extension: string): string[] {
  const taken = new Set<string>();

  return titles.map((title) => {
    const base = sanitizeFilenamePart(title);
    let filename = `${base}${extension}`;
    for (let copy = 2; taken.has(filename.toLowerCase()); copy += 1) {
      filename = `${base} (${copy})${extension}`;
    }

    taken.add(filename.toLowerCase());
    return filename;
  });
}

/** Local date as `YYYY-MM-DD`, for dated file names */
export function formatFilenameDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
