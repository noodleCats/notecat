import { describe, expect, it } from "vitest";
import { isComposing, toAriaKeyshortcuts } from "@/lib/keyboard";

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
    expect(isComposing(keydown({ isComposing: true, keyCode: 229 }))).toBe(
      true,
    );
  });

  it("is true for Safari's commit keydown after compositionend", () => {
    expect(isComposing(keydown({ keyCode: 229 }))).toBe(true);
  });
});
