import { describe, expect, it } from "vitest";
import {
  formatFilenameDate,
  sanitizeFilenamePart,
  titleFromFilename,
  uniqueFilenames,
} from "@/lib/filename";

describe("sanitizeFilenamePart", () => {
  it("removes characters file systems reject", () => {
    expect(sanitizeFilenamePart('a<b>c:d"e/f\\g|h?i*j')).toBe("abcdefghij");
  });

  it("collapses whitespace and drops control characters", () => {
    expect(sanitizeFilenamePart("  hello \t\n world\u0007 ")).toBe(
      "hello world",
    );
  });

  it("falls back to 'untitled' when nothing is left", () => {
    expect(sanitizeFilenamePart("  ???  ")).toBe("untitled");
  });

  it("caps the length without leaving trailing spaces", () => {
    const result = sanitizeFilenamePart(`${"a".repeat(63)} bcd`);
    expect(result).toBe("a".repeat(63));
  });
});

describe("titleFromFilename", () => {
  it("strips text and Markdown extensions in any case", () => {
    expect(titleFromFilename("Groceries.TXT")).toBe("Groceries");
    expect(titleFromFilename("README.md")).toBe("README");
    expect(titleFromFilename("Ideas.Markdown")).toBe("Ideas");
  });

  it("strips only the last extension, and leaves unknown ones", () => {
    expect(titleFromFilename("notes.md.txt")).toBe("notes.md");
    expect(titleFromFilename("v1.2")).toBe("v1.2");
  });

  it("drops folders from zip paths", () => {
    expect(titleFromFilename("notes/2026/Ideas.txt")).toBe("Ideas");
    expect(titleFromFilename("notes\\Ideas.txt")).toBe("Ideas");
  });

  it("falls back to 'Untitled' for empty names", () => {
    expect(titleFromFilename(".txt")).toBe("Untitled");
  });
});

describe("uniqueFilenames", () => {
  it("numbers repeated titles, ignoring case", () => {
    expect(uniqueFilenames(["Note", "note", "Note", "Other"], ".txt")).toEqual([
      "Note.txt",
      "note (2).txt",
      "Note (3).txt",
      "Other.txt",
    ]);
  });

  it("skips numbers already taken by other titles", () => {
    expect(uniqueFilenames(["Note (2)", "Note", "Note"], ".txt")).toEqual([
      "Note (2).txt",
      "Note.txt",
      "Note (3).txt",
    ]);
  });

  it("treats titles that sanitize to the same name as repeats", () => {
    expect(uniqueFilenames(["", "???"], ".txt")).toEqual([
      "untitled.txt",
      "untitled (2).txt",
    ]);
  });
});

describe("formatFilenameDate", () => {
  it("pads months and days", () => {
    expect(formatFilenameDate(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
});
