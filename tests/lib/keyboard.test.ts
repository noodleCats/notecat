import { describe, expect, it } from "vitest";
import {
  formatShortcut,
  isComposing,
  matchesShortcut,
  shortcutKey,
  toAriaKeyshortcuts,
} from "@/lib/keyboard";

describe("formatShortcut", () => {
  it("formats a lone key", () => {
    expect(formatShortcut({ key: "N" })).toBe("N");
  });

  it("puts modifiers first, in the order `Kbd` shows them", () => {
    expect(
      formatShortcut({ key: "K", shift: true, alt: true, ctrl: true }),
    ).toBe("Ctrl+Alt+Shift+K");
  });
});

describe("toAriaKeyshortcuts", () => {
  it("formats a lone key", () => {
    expect(toAriaKeyshortcuts({ key: "N" })).toBe("N");
  });

  it("puts modifiers first, in the order the spec's examples use", () => {
    expect(
      toAriaKeyshortcuts({ key: "K", shift: true, alt: true, ctrl: true }),
    ).toBe("Control+Alt+Shift+K");
  });
});

// The tests run in Node, which has no `KeyboardEvent`
function keydown(init: Partial<KeyboardEvent>): KeyboardEvent {
  return { isComposing: false, keyCode: 13, ...init } as KeyboardEvent;
}

describe("isComposing", () => {
  it("is false for an ordinary key press", () => {
    expect(isComposing(keydown({}))).toBe(false);
  });

  it("is true during a composition", () => {
    expect(isComposing(keydown({ isComposing: true }))).toBe(true);
  });

  it("is true for Safari's commit keydown after compositionend", () => {
    expect(isComposing(keydown({ keyCode: 229 }))).toBe(true);
  });
});

describe("shortcutKey", () => {
  it("uses the produced letter on Latin layouts", () => {
    expect(shortcutKey({ key: "b", code: "KeyB" })).toBe("b");
  });

  it("follows the layout rather than the key's position", () => {
    // AZERTY: the key labelled A sits where QWERTY has Q
    expect(shortcutKey({ key: "a", code: "KeyQ" })).toBe("a");
  });

  it("ignores Caps Lock", () => {
    expect(shortcutKey({ key: "B", code: "KeyB" })).toBe("b");
  });

  it("falls back to the physical key on non-Latin layouts", () => {
    expect(shortcutKey({ key: "л", code: "KeyK" })).toBe("k");
  });

  it("falls back to the physical key for macOS Option combinations", () => {
    expect(shortcutKey({ key: "Dead", code: "KeyN" })).toBe("n");
    expect(shortcutKey({ key: "∑", code: "KeyW" })).toBe("w");
  });

  it("passes other keys through, lowercased", () => {
    expect(shortcutKey({ key: "Escape", code: "Escape" })).toBe("escape");
  });
});

function press(init: Partial<KeyboardEvent>): KeyboardEvent {
  return keydown({
    key: "",
    code: "",
    ctrlKey: false,
    altKey: false,
    shiftKey: false,
    ...init,
  });
}

describe("matchesShortcut", () => {
  it("matches the key with exactly the given modifiers", () => {
    const ctrlB = { key: "b", ctrl: true };
    expect(
      matchesShortcut(press({ key: "b", code: "KeyB", ctrlKey: true }), ctrlB),
    ).toBe(true);
    expect(matchesShortcut(press({ key: "b", code: "KeyB" }), ctrlB)).toBe(
      false,
    );
    expect(
      matchesShortcut(
        press({ key: "B", code: "KeyB", ctrlKey: true, shiftKey: true }),
        ctrlB,
      ),
    ).toBe(false);
  });

  it("matches with Caps Lock on", () => {
    expect(
      matchesShortcut(press({ key: "B", code: "KeyB", ctrlKey: true }), {
        key: "b",
        ctrl: true,
      }),
    ).toBe(true);
  });

  it("matches Option+N on macOS", () => {
    expect(
      matchesShortcut(press({ key: "Dead", code: "KeyN", altKey: true }), {
        key: "n",
        alt: true,
      }),
    ).toBe(true);
  });

  it("matches regardless of the shortcut's case", () => {
    expect(
      matchesShortcut(press({ key: "k", code: "KeyK", ctrlKey: true }), {
        key: "K",
        ctrl: true,
      }),
    ).toBe(true);
  });
});
