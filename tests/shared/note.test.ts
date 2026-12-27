import {
  arrangePins,
  getInvalidNoteFields,
  isNote,
  pinnedFirst,
  type Note,
} from "@/shared/note";
import { MAX_VALID_TIMESTAMP_MS } from "@/shared/timestamp";
import type { UUIDv4 } from "@/shared/uuid";
import { describe, expect, it } from "vitest";

const validNote = {
  id: "ae2579ca-02c1-4482-9b33-828a3ee71c05",
  title: "notecat",
  content: "a minimal notes app with multi-note support",
  createdAt: 1790240070900,
  updatedAt: 1790240117973,
};

describe("isNote", () => {
  it("accepts a complete note", () => {
    expect(isNote(validNote)).toBe(true);
  });

  it("accepts empty titles and contents", () => {
    expect(isNote({ ...validNote, title: "", content: "" })).toBe(true);
  });

  it("allows additional properties", () => {
    expect(isNote({ ...validNote, tag: "personal" })).toBe(true);
  });

  it("accepts a trashed note", () => {
    expect(isNote({ ...validNote, deletedAt: 1790240200000 })).toBe(true);
  });

  it("accepts a pinned note", () => {
    expect(isNote({ ...validNote, pinIndex: 0 })).toBe(true);
  });

  it.each([-1, NaN, "1790240200000", null])(
    "rejects a `deletedAt` of %j",
    (value) => {
      expect(isNote({ ...validNote, deletedAt: value })).toBe(false);
    },
  );

  it.each([-1, 0.5, NaN, Infinity, "0", null])(
    "rejects a `pinIndex` of %j",
    (value) => {
      expect(isNote({ ...validNote, pinIndex: value })).toBe(false);
    },
  );

  it.each([
    "",
    "not-a-uuid",
    "123e4567-e89b-12d3-a456-426614174000",
    "123e4567-e89b-42d3-7456-426614174000",
    "123e4567-e89b-42d3-a456-426614174000-extra",
  ])("rejects an invalid UUIDv4: %j", (id) => {
    expect(isNote({ ...validNote, id })).toBe(false);
  });

  it.each([null, undefined, "note", [], {}])(
    "rejects non-note input %j",
    (value) => {
      expect(isNote(value)).toBe(false);
    },
  );

  it.each(["id", "title", "content", "createdAt", "updatedAt"] as const)(
    "rejects a note missing %s",
    (field) => {
      const note: Partial<typeof validNote> = { ...validNote };
      delete note[field];
      expect(isNote(note)).toBe(false);
    },
  );

  it.each([
    ["id", 123],
    ["title", 123],
    ["content", 123],
    ["createdAt", "1700000000000"],
    ["updatedAt", "1700000001000"],
  ])("rejects %s with the wrong type (%j)", (field, value) => {
    expect(isNote({ ...validNote, [field]: value })).toBe(false);
  });

  ["createdAt", "updatedAt"].forEach((field) => {
    it.each([0, MAX_VALID_TIMESTAMP_MS])(
      "accepts timestamp boundary %s",
      (value) => {
        expect(isNote({ ...validNote, [field]: value })).toBe(true);
      },
    );

    it.each([-1, NaN, Infinity, -Infinity, MAX_VALID_TIMESTAMP_MS + 1])(
      "rejects invalid timestamp %s",
      (value) => {
        expect(isNote({ ...validNote, [field]: value })).toBe(false);
      },
    );
  });
});

const note = (id: string, pinIndex?: number) =>
  ({ ...validNote, id, pinIndex }) as Note;

const idsOf = (notes: Note[]) => notes.map(({ id }) => id).join("");

describe("pinnedFirst", () => {
  it("puts pinned notes on top, in the order of their indexes", () => {
    const notes = [note("b"), note("d", 1), note("a"), note("c", 0)];
    expect(idsOf(pinnedFirst(notes))).toBe("cdba");
  });

  it("orders pins that share an index the same way every time", () => {
    const notes = [note("c", 1), note("b", 0), note("a", 0)];
    expect(idsOf(pinnedFirst(notes))).toBe("abc");
    expect(idsOf(pinnedFirst(notes.toReversed()))).toBe("abc");
  });

  it("leaves the given notes in place", () => {
    const notes = [note("a"), note("b", 0)];
    pinnedFirst(notes);
    expect(idsOf(notes)).toBe("ab");
  });
});

const arrange = (pins: Note[], id: string, index: number | null) =>
  Object.fromEntries(arrangePins(pins, id as UUIDv4, index));

describe("arrangePins", () => {
  const pins = [note("a", 0), note("b", 1), note("c", 2)];

  it("makes room for a newly pinned note", () => {
    expect(arrange([], "x", 0)).toEqual({ x: 0 });
    expect(arrange(pins, "x", 0)).toEqual({ x: 0, a: 1, b: 2, c: 3 });
    expect(arrange(pins, "x", 2)).toEqual({ x: 2, c: 3 });
    expect(arrange(pins, "x", 3)).toEqual({ x: 3 });
  });

  it("only changes the pins that move", () => {
    expect(arrange(pins, "c", 0)).toEqual({ c: 0, a: 1, b: 2 });
    expect(arrange(pins, "a", 1)).toEqual({ b: 0, a: 1 });
  });

  it("changes nothing when a pin stays where it is", () => {
    expect(arrange(pins, "b", 1)).toEqual({});
  });

  it("unpins without touching the others", () => {
    expect(arrange(pins, "b", null)).toEqual({ b: null });
  });

  it("clears up gaps and shared indexes", () => {
    const uneven = [note("a", 0), note("b", 0), note("c", 5)];
    expect(arrange(uneven, "c", 1)).toEqual({ c: 1, b: 2 });
  });
});

describe("getInvalidNoteFields", () => {
  it("returns nothing for a valid note", () => {
    expect(getInvalidNoteFields(validNote)).toEqual([]);
  });

  it("names every missing or invalid field", () => {
    const { title: _, ...untitled } = validNote;
    expect(
      getInvalidNoteFields({ ...untitled, updatedAt: "today", deletedAt: -1 }),
    ).toEqual(["title", "updatedAt", "deletedAt"]);
  });
});
