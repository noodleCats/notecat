import { describe, expect, it } from "vitest";
import { DBError } from "@/data/db";
import { formatErrorChain } from "@/lib/error";

describe("formatErrorChain", () => {
  it("includes the name, message and stack of every cause", () => {
    const quota = new DOMException("Disk is full", "QuotaExceededError");
    const query = new DBError({
      type: "query-failed",
      op: "getAll",
      cause: quota,
    });
    const error = new Error("Failed to load notes", { cause: query });

    const [first, second, third, ...rest] =
      formatErrorChain(error).split("\n\n");

    expect(rest).toEqual([]);
    expect(first).toBe(error.stack);
    expect(second).toBe(`Caused by: ${query.stack}`);
    expect(second).toContain(
      "DBError: Database operation 'getAll' failed: Disk is full\n",
    );
    expect(third).toContain("Caused by: QuotaExceededError: Disk is full");
  });

  it("adds the heading to stacks that lack one", () => {
    const error = new TypeError("Nope");
    error.stack = "run@app.js:1:2";

    expect(formatErrorChain(error)).toBe("TypeError: Nope\nrun@app.js:1:2");
  });

  it("includes causes that aren't errors", () => {
    const error = new Error("Nope", { cause: "a string" });
    expect(formatErrorChain(error)).toMatch(/\n\nCaused by: a string$/u);
  });

  it("stops when the chain loops", () => {
    const error = new Error("Outer");
    error.cause = new Error("Inner", { cause: error });

    expect(formatErrorChain(error).split("\n\n")).toHaveLength(2);
  });
});
