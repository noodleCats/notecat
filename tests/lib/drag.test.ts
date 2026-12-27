import { describe, expect, it } from "vitest";
import { nearestPlace } from "@/lib/drag";

describe("nearestPlace", () => {
  const rows = [60, 40, 60];
  const place = (top: number) => nearestPlace(top, 100, rows);

  it("changes halfway past each row", () => {
    expect([100, 129, 130, 179, 180, 229, 230].map(place)).toEqual([
      0, 0, 1, 1, 2, 2, 3,
    ]);
  });

  it("stays within the rows", () => {
    expect(place(-500)).toBe(0);
    expect(place(5000)).toBe(3);
  });

  it("has one place without any rows", () => {
    expect(nearestPlace(500, 100, [])).toBe(0);
  });
});
