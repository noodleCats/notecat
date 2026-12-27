import { strToU8, unzipSync, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { createTextZip, readTextZip } from "@/lib/zip";

describe("createTextZip", () => {
  it("round-trips text files through readTextZip", () => {
    const archive = createTextZip([
      { name: "b.txt", content: "second" },
      { name: "a.txt", content: "héllo 👋\nworld" },
    ]);

    expect(readTextZip(archive)).toEqual([
      { name: "a.txt", content: "héllo 👋\nworld" },
      { name: "b.txt", content: "second" },
    ]);
  });

  it("accepts timestamps a zip can't store", () => {
    const archive = createTextZip([
      { name: "old.txt", content: "", modifiedAt: 0 },
      { name: "new.txt", content: "", modifiedAt: 8.64e15 },
    ]);

    expect(Object.keys(unzipSync(archive))).toEqual(["old.txt", "new.txt"]);
  });
});

describe("readTextZip", () => {
  it("keeps only text and Markdown files, skipping folders and macOS metadata", () => {
    const archive = zipSync({
      "notes/": new Uint8Array(),
      "notes/Ideas.TXT": strToU8("ideas"),
      "notes/Plans.md": strToU8("# Plans"),
      "notes/image.png": new Uint8Array([1, 2, 3]),
      "notes/.hidden.txt": strToU8("hidden"),
      "__MACOSX/notes/Ideas.TXT": strToU8("metadata"),
    });

    expect(readTextZip(archive)).toEqual([
      { name: "notes/Ideas.TXT", content: "ideas" },
      { name: "notes/Plans.md", content: "# Plans" },
    ]);
  });

  it("strips a UTF-8 byte order mark", () => {
    const archive = zipSync({
      "bom.txt": new Uint8Array([0xef, 0xbb, 0xbf, ...strToU8("text")]),
    });

    expect(readTextZip(archive)).toEqual([
      { name: "bom.txt", content: "text" },
    ]);
  });

  it("sorts files by name, numbers included", () => {
    const archive = zipSync({
      "Note 10.txt": strToU8(""),
      "Note 2.txt": strToU8(""),
    });

    expect(readTextZip(archive).map(({ name }) => name)).toEqual([
      "Note 2.txt",
      "Note 10.txt",
    ]);
  });

  it("throws on data that isn't a zip", () => {
    expect(() => readTextZip(strToU8("not a zip"))).toThrow();
  });
});
