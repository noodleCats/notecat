import { okAsync } from "neverthrow";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as DBModule from "@/data/db";
import type { UUIDv4 } from "@/shared/uuid";

const records = new Map<string, unknown>();

// Node has no IndexedDB, so this stands in for the opened database
vi.mock("@/data/db", async (importOriginal) => ({
  ...(await importOriginal<typeof DBModule>()),
  getDatabase: () =>
    okAsync({
      transaction: () => ({
        store: {
          getAllKeys: async () => [...records.keys()],
          getAll: async () => [...records.values()],
          get: async (key: string) => records.get(key),
        },
      }),
    }),
}));

const OLDER_ID = "ae2579ca-02c1-4482-9b33-828a3ee71c05";
const BROKEN_ID = "b1c5b1c8-55f0-4a3b-9d0e-0d5f3c1f7a11";
const NEWER_ID = "c9a0f6c2-7c1d-4e52-8a44-5f2f5d0b9e22";

function storedNote(id: string, updatedAt: number) {
  return { id, title: "Title", content: "Content", createdAt: 1, updatedAt };
}

beforeEach(() => {
  records.clear();
  // Which notes were already logged is remembered per module instance
  vi.resetModules();
  vi.spyOn(console, "error").mockReset();
});

describe("getAllNotes", () => {
  it("skips malformed notes and still returns the rest, newest first", async () => {
    const older = storedNote(OLDER_ID, 1);
    const newer = storedNote(NEWER_ID, 2);
    records.set(OLDER_ID, older);
    records.set(BROKEN_ID, { title: "Secret title", content: 123 });
    records.set(NEWER_ID, newer);
    const { getAllNotes } = await import("@/data/storage");

    const result = await getAllNotes();

    expect(result.unwrapOr([])).toEqual([newer, older]);
  });

  it("logs a malformed note's key and invalid fields once", async () => {
    records.set(OLDER_ID, storedNote(OLDER_ID, 1));
    records.set(BROKEN_ID, { title: "Secret title", content: 123 });
    const { getAllNotes } = await import("@/data/storage");

    await getAllNotes();
    await getAllNotes();

    expect(console.error).toHaveBeenCalledTimes(1);
    expect(console.error).toHaveBeenCalledWith(
      "Skipped malformed note:",
      expect.objectContaining({
        message: `Stored note ${BROKEN_ID} is malformed (missing or invalid: id, content, createdAt, updatedAt)`,
      }),
    );
  });
});

describe("getNotes", () => {
  it("reads only the given notes, skipping missing and malformed ones", async () => {
    const wanted = storedNote(OLDER_ID, 1);
    records.set(OLDER_ID, wanted);
    records.set(NEWER_ID, storedNote(NEWER_ID, 2));
    records.set(BROKEN_ID, { title: "Secret title", content: 123 });
    const { getNotes } = await import("@/data/storage");

    const missingId = "d4b2a7de-3f0c-4f7e-b1a6-6b9f0e8c1d33";
    const result = await getNotes([
      BROKEN_ID as UUIDv4,
      missingId as UUIDv4,
      OLDER_ID as UUIDv4,
    ]);

    expect(result.unwrapOr([])).toEqual([wanted]);
    expect(console.error).toHaveBeenCalledTimes(1);
  });
});
