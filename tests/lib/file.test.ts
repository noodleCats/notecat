import { describe, expect, it } from "vitest";
import { isTextFile, isZipFile } from "@/lib/file";

function file(name: string, type = ""): File {
  return new File([], name, { type });
}

describe("isZipFile", () => {
  it("accepts zips by extension or type", () => {
    expect(isZipFile(file("notes.ZIP"))).toBe(true);
    expect(isZipFile(file("notes", "application/zip"))).toBe(true);
    expect(isZipFile(file("notes", "application/x-zip-compressed"))).toBe(true);
  });

  it("rejects other files", () => {
    expect(isZipFile(file("notes.txt", "text/plain"))).toBe(false);
    expect(isZipFile(file("zip"))).toBe(false);
  });
});

describe("isTextFile", () => {
  it("accepts text files by extension or type", () => {
    expect(isTextFile(file("note.TXT"))).toBe(true);
    expect(isTextFile(file("note", "text/plain"))).toBe(true);
  });

  it("accepts Markdown files by extension or type", () => {
    // Not every system knows the type of Markdown files
    expect(isTextFile(file("note.MD"))).toBe(true);
    expect(isTextFile(file("note.markdown"))).toBe(true);
    expect(isTextFile(file("note", "text/markdown"))).toBe(true);
  });

  it("rejects other files, including other kinds of text", () => {
    expect(isTextFile(file("photo.png", "image/png"))).toBe(false);
    expect(isTextFile(file("page.html", "text/html"))).toBe(false);
    expect(isTextFile(file("txt"))).toBe(false);
    expect(isTextFile(file("readme.mdx"))).toBe(false);
  });
});
