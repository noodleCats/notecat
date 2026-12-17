import { describe, expect, it } from "vitest";
import { getByteSize, getWordCount } from "@/lib/stats";

describe("getWordCount", () => {
  it("counts an empty note as zero words", () => {
    expect(getWordCount("   \n\t ")).toBe(0);
  });

  it("separates words around punctuation and newlines", () => {
    expect(getWordCount("Hello, world!\nAnother note.")).toBe(4);
  });

  it("preserves the existing separators and Unicode words", () => {
    expect(getWordCount('.;,!?/\\()[]{}"“”—-`\n\t')).toBe(0);
    expect(getWordCount("АБВГД\u00A0世界\u2003don't foo:bar 👋")).toBe(5);
    expect(getWordCount("one two three")).toBe(3);
  });

  it("ignores standalone symbols like Markdown markers", () => {
    expect(getWordCount("# Title\n* item & more | … «quote»")).toBe(4);
  });

  it("keeps numbers and abbreviations whole", () => {
    expect(getWordCount("3.14 1,000 e.g.")).toBe(3);
  });

  it("segments languages written without spaces", () => {
    expect(getWordCount("我喜欢吃苹果")).toBe(4);
    expect(getWordCount("สวัสดีครับ")).toBe(2);
  });

  it("counts each emoji, including ZWJ sequences, once", () => {
    expect(getWordCount("👨‍👩‍👧‍👦 👋👋 ok")).toBe(4);
  });

  it("counts lines around one that needs the segmenter", () => {
    const line = "word ".repeat(100);
    expect(getWordCount(`${line}\n世界 ok\n${line}`)).toBe(202);
    expect(getWordCount(`one two\n👋\n${line}\nthree`)).toBe(104);
  });

  it("matches Intl.Segmenter on arbitrary text", () => {
    const segmenter = new Intl.Segmenter(undefined, { granularity: "word" });
    const countSegments = (text: string) =>
      [...segmenter.segment(text)].filter(
        ({ segment, isWordLike }) =>
          isWordLike || /\p{Extended_Pictographic}/u.test(segment),
      ).length;

    // Seeded, so a failure can be reproduced
    let seed = 1;
    const random = (limit: number) => {
      seed = (seed * 16_807) % 2_147_483_647;
      return seed % limit;
    };
    const common = Array.from("abé019__..,,;::''’- \n");
    const varied = [
      ...Array.from(
        "aZéßøĐǅ09_.,:;'’‘\"“”–—…•«»×÷©ªµ½-/@#$()*\n\r\t 日本ไдΩ😀",
      ),
      "\u00A0",
      "\u00AD",
      "\u0301",
      "\u200D",
      "\uD800",
    ];

    const mismatches: string[] = [];
    for (let round = 0; round < 20_000; round += 1) {
      const characters = round % 2 === 0 ? common : varied;
      const text = Array.from(
        { length: 1 + random(16) },
        () => characters[random(characters.length)],
      ).join("");
      if (getWordCount(text) !== countSegments(text)) mismatches.push(text);
    }
    expect(mismatches).toEqual([]);
  });
});

describe("getByteSize", () => {
  it.each([
    "",
    "ASCII\r\n\0",
    "世界",
    "АБВГД",
    "\uD800",
    "\uDC00",
    "\uD800a",
    "\uD800\uD800\uDC00",
    "\uDBFF\uDFFF",
  ])("matches Blob's UTF-8 encoding for %j", (text) =>
    expect(getByteSize(text)).toBe(new Blob([text]).size),
  );
});
