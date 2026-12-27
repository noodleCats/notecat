const MAX_FILENAME_PART_LENGTH = 64;
const TEXT_EXTENSION_REGEX = /\.(?:txt|md|markdown)$/iu;

export function hasTextExtension(filename: string): boolean {
  return TEXT_EXTENSION_REGEX.test(filename);
}

export function sanitizeFilenamePart(value: string): string {
  const sanitized = Array.from(value.trim())
    .filter((character) => character >= " " && !/[<>:"/\\|?*]/u.test(character))
    .join("")
    .replaceAll(/\s+/gu, " ")
    .slice(0, MAX_FILENAME_PART_LENGTH)
    .trim();

  return sanitized || "untitled";
}

export function titleFromFilename(filename: string): string {
  const basename = filename.split(/[/\\]/u).at(-1) ?? "";
  const title = basename.replace(TEXT_EXTENSION_REGEX, "").trim();
  return title || "Untitled";
}

/** Names are compared ignoring case, since most file systems do too */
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

export function formatFilenameDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
