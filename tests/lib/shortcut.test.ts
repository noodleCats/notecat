import { describe, expect, it } from "vitest";
import { toAriaKeyshortcuts } from "@/lib/shortcut";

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
