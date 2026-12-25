import { beforeEach, describe, expect, it, vi } from "vitest";
import { variables } from "@/data/variables";
import type { UUIDv4 } from "@/shared/uuid";

const NOTE_ID = "ae2579ca-02c1-4482-9b33-828a3ee71c05" as UUIDv4;
const OTHER_NOTE_ID = "c9a0f6c2-7c1d-4e52-8a44-5f2f5d0b9e22" as UUIDv4;

const { local, session } = vi.hoisted(() => ({
  local: new Map<string, string>(),
  session: new Map<string, string>(),
}));

function createFakeStore(values: Map<string, string>) {
  return {
    get: (name: string) => values.get(name) ?? null,
    set(name: string, value: string | null) {
      if (value === null) values.delete(name);
      else values.set(name, value);
    },
  };
}

vi.mock(import("@/data/store"), () => ({
  variableStore: {
    local: createFakeStore(local),
    session: createFakeStore(session),
  },
}));

beforeEach(() => {
  local.clear();
  session.clear();
});

describe("variables", () => {
  it("uses the fallback when nothing is stored", () => {
    expect(variables.theme.get()).toBe("system");
    expect(variables.byteSizeShown.get()).toBe(false);
    expect(variables.scrollPosition(NOTE_ID).get()).toBe(0);
    expect(variables.activeNoteId.get()).toBeNull();
  });

  it("uses the fallback for invalid stored values", () => {
    local.set("theme", "banana");
    local.set("editor-spellcheck", "yes");
    local.set("active-note-id", "not-a-uuid");

    expect(variables.theme.get()).toBe("system");
    expect(variables.editorSpellcheck.get()).toBe(false);
    expect(variables.activeNoteId.get()).toBeNull();
  });

  it.each(["", "wide", "0", "-300", "Infinity", "NaN"])(
    "rejects %j as a scroll position",
    (stored) => {
      session.set(`scroll-position:${NOTE_ID}`, stored);

      expect(variables.scrollPosition(NOTE_ID).get()).toBe(0);
    },
  );

  it("parses stored values", () => {
    local.set("theme", "dark");
    local.set("show-byte-size", "false");
    local.set("editor-spellcheck", "true");
    local.set("active-note-id", NOTE_ID);
    session.set(`scroll-position:${NOTE_ID}`, "300.5");

    expect(variables.theme.get()).toBe("dark");
    expect(variables.byteSizeShown.get()).toBe(false);
    expect(variables.editorSpellcheck.get()).toBe(true);
    expect(variables.activeNoteId.get()).toBe(NOTE_ID);
    expect(variables.scrollPosition(NOTE_ID).get()).toBe(300.5);
  });

  it("stores values as strings in the variable's scope", () => {
    variables.editorSpellcheck.set(true);
    variables.editorFont.set("monospace");
    variables.scrollPosition(NOTE_ID).set(300.5);

    expect(Object.fromEntries(local)).toEqual({
      "editor-spellcheck": "true",
      "editor-font": "monospace",
    });
    expect(Object.fromEntries(session)).toEqual({
      [`scroll-position:${NOTE_ID}`]: "300.5",
    });
  });

  it("removes the key when set to the fallback", () => {
    local.set("theme", "dark");
    local.set("active-note-id", NOTE_ID);

    variables.theme.set("system");
    variables.activeNoteId.set(null);

    expect(variables.theme.get()).toBe("system");
    expect(variables.activeNoteId.get()).toBeNull();
    expect(local.size).toBe(0);
  });

  it("keeps a separate scroll position for each note", () => {
    variables.scrollPosition(NOTE_ID).set(42);

    expect(variables.scrollPosition(NOTE_ID).get()).toBe(42);
    expect(variables.scrollPosition(OTHER_NOTE_ID).get()).toBe(0);
    expect(session.get(`scroll-position:${NOTE_ID}`)).toBe("42");
  });
});
