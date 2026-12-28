import { okAsync } from "neverthrow";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as DBModule from "@/data/db";
import type { Note } from "@/shared/note";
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
          put: async (value: unknown, key: string) => {
            records.set(key, value);
          },
          clear: async () => records.clear(),
        },
        done: Promise.resolve(),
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

async function merge(...notes: object[]) {
  const { mergeNotes } = await import("@/data/storage");
  const result = await mergeNotes(notes as Note[]);
  expect(result.isOk()).toBe(true);
}

describe("mergeNotes", () => {
  it("adds missing notes and keeps the ones that aren't in the backup", async () => {
    const existing = storedNote(OLDER_ID, 1);
    const added = storedNote(NEWER_ID, 2);
    records.set(OLDER_ID, existing);

    await merge(added);

    expect([...records.values()]).toEqual([existing, added]);
  });

  it("overwrites a stored note with a newer copy", async () => {
    records.set(OLDER_ID, storedNote(OLDER_ID, 1));
    const newer = { ...storedNote(OLDER_ID, 2), content: "Newer" };

    await merge(newer);

    expect(records.get(OLDER_ID)).toEqual(newer);
  });

  it.each([1, 2])(
    "keeps the stored note over a copy from %j when it changed at 2",
    async (updatedAt) => {
      const existing = storedNote(OLDER_ID, 2);
      records.set(OLDER_ID, existing);

      await merge({ ...storedNote(OLDER_ID, updatedAt), content: "Backup" });

      expect(records.get(OLDER_ID)).toEqual(existing);
    },
  );

  it("keeps a note in the trash if it was trashed after the backup", async () => {
    const trashed = { ...storedNote(OLDER_ID, 1), deletedAt: 3 };
    records.set(OLDER_ID, trashed);

    await merge(storedNote(OLDER_ID, 1));

    expect(records.get(OLDER_ID)).toEqual(trashed);
  });

  it("doesn't trash a note that was restored after the backup", async () => {
    const restored = storedNote(OLDER_ID, 4);
    records.set(OLDER_ID, restored);

    await merge({ ...storedNote(OLDER_ID, 1), deletedAt: 3 });

    expect(records.get(OLDER_ID)).toEqual(restored);
  });

  it("repairs a malformed stored note", async () => {
    records.set(OLDER_ID, { title: "Secret title", content: 123 });
    const backup = storedNote(OLDER_ID, 1);

    await merge(backup);

    expect(records.get(OLDER_ID)).toEqual(backup);
  });
});

describe("replaceAllNotes", () => {
  it("leaves only the given notes, even if the stored ones are newer", async () => {
    const backup = [storedNote(OLDER_ID, 1)];
    records.set(OLDER_ID, storedNote(OLDER_ID, 5));
    records.set(NEWER_ID, { ...storedNote(NEWER_ID, 2), deletedAt: 3 });
    records.set(BROKEN_ID, { title: "Secret title", content: 123 });
    const { replaceAllNotes } = await import("@/data/storage");

    const result = await replaceAllNotes(backup as Note[]);

    expect(result.isOk()).toBe(true);
    expect([...records.values()]).toEqual(backup);
  });
});

async function pin(indexes: Record<string, number | null>) {
  const { pinStoredNotes } = await import("@/data/storage");
  return pinStoredNotes(
    new Map(Object.entries(indexes)) as Map<UUIDv4, number | null>,
  );
}

describe("pinStoredNotes", () => {
  it("pins and unpins without counting as an edit", async () => {
    const note = storedNote(OLDER_ID, 1);
    records.set(OLDER_ID, note);

    await pin({ [OLDER_ID]: 5 });
    expect(records.get(OLDER_ID)).toEqual({ ...note, pinIndex: 5 });

    await pin({ [OLDER_ID]: null });
    expect(records.get(OLDER_ID)).toStrictEqual(note);
  });

  it("gives each note its own index", async () => {
    const older = { ...storedNote(OLDER_ID, 1), pinIndex: 5 };
    const newer = storedNote(NEWER_ID, 2);
    records.set(OLDER_ID, older);
    records.set(NEWER_ID, newer);

    await pin({ [OLDER_ID]: 9, [NEWER_ID]: 5 });

    expect(records.get(OLDER_ID)).toEqual({ ...older, pinIndex: 9 });
    expect(records.get(NEWER_ID)).toEqual({ ...newer, pinIndex: 5 });
  });

  it("leaves out notes that were trashed or deleted in the meantime", async () => {
    const trashed = { ...storedNote(OLDER_ID, 1), deletedAt: 3 };
    const note = storedNote(NEWER_ID, 2);
    records.set(OLDER_ID, trashed);
    records.set(NEWER_ID, note);

    const written = await pin({ [OLDER_ID]: 7, [BROKEN_ID]: 6, [NEWER_ID]: 5 });

    expect(written.unwrapOr(null)).toEqual([NEWER_ID]);
    expect(records.get(OLDER_ID)).toEqual(trashed);
    expect(records.has(BROKEN_ID)).toBe(false);
    expect(records.get(NEWER_ID)).toEqual({ ...note, pinIndex: 5 });
  });
});
