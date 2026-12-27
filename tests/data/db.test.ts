import { openDB } from "idb";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("idb", () => ({ openDB: vi.fn(async () => ({})) }));

beforeEach(() => {
  vi.mocked(openDB).mockClear();
  // The connection is remembered per module instance
  vi.resetModules();
  vi.spyOn(console, "warn").mockReset();
});

describe("getDatabase", () => {
  it("reuses the open connection", async () => {
    const { getDatabase } = await import("@/data/db");

    const first = await getDatabase();
    const second = await getDatabase();

    expect(openDB).toHaveBeenCalledTimes(1);
    expect(second.unwrapOr(null)).toBe(first.unwrapOr(null));
  });

  it("opens a new connection after the browser closes the current one", async () => {
    const { getDatabase } = await import("@/data/db");

    const first = await getDatabase();
    vi.mocked(openDB).mock.calls[0][2]?.terminated?.();
    const second = await getDatabase();

    expect(openDB).toHaveBeenCalledTimes(2);
    expect(second.isOk()).toBe(true);
    expect(second.unwrapOr(null)).not.toBe(first.unwrapOr(null));
  });

  it("tries again after failing to open", async () => {
    vi.mocked(openDB).mockRejectedValueOnce(new Error("Nope"));
    const { getDatabase } = await import("@/data/db");

    const first = await getDatabase();
    const second = await getDatabase();

    expect(first.isErr()).toBe(true);
    expect(second.isOk()).toBe(true);
  });
});
