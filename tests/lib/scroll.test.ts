import { describe, expect, it } from "vitest";
import { createScrollDirection } from "@/lib/scroll";

function scrollThrough(tops: number[], start = 0): boolean[] {
  const direction = createScrollDirection();
  direction.reset(start);
  return tops.map((top) => direction.update(top, 1000));
}

describe("createScrollDirection", () => {
  it("needs some distance before it counts as scrolling down", () => {
    expect(scrollThrough([10, 20, 31, 32])).toEqual([
      false,
      false,
      false,
      true,
    ]);
  });

  it("turns around from the furthest point, not where it started", () => {
    expect(scrollThrough([100, 300, 280, 310, 279, 278])).toEqual([
      true,
      true,
      true,
      true,
      true,
      false,
    ]);
  });

  it("isn't scrolling down at either end", () => {
    expect(scrollThrough([500, 999.5])).toEqual([true, false]);
    expect(scrollThrough([40, 20, 0])).toEqual([true, true, false]);
  });

  it("ignores being moved by something else", () => {
    expect(scrollThrough([600, 610], 600)).toEqual([false, false]);
  });
});
