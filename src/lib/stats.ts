import { countGraphemes } from "unicode-segmenter/grapheme";

export function getCharacterCount(text: string): number {
  return countGraphemes(text);
}

const wordSegmenter = new Intl.Segmenter(undefined, { granularity: "word" });
const EMOJI_REGEX = /\p{Extended_Pictographic}/u;

function countWordsWithSegmenter(text: string): number {
  let count = 0;
  for (const { segment, isWordLike } of wordSegmenter.segment(text)) {
    if (isWordLike || EMOJI_REGEX.test(segment)) count += 1;
  }
  return count;
}

// How a character affects word boundaries, after the rules in
// https://unicode.org/reports/tr29/#Word_Boundary_Rules
const SEPARATOR = 0;
const LETTER = 1;
const DIGIT = 2;
const CONNECTOR = 3;
const MID_LETTER = 4;
const MID_NUMBER = 5;
const MID_WORD = 6;
const UNKNOWN = 7;

const CHARACTER_CLASSES = createCharacterClasses();

const LINE_FEED = 0x0a;
const MIN_SEGMENTER_LENGTH = 256;

function createCharacterClasses(): Uint8Array {
  const classes = new Uint8Array(0x250).fill(UNKNOWN);
  const assign = (characters: string, value: number) => {
    for (const character of characters)
      classes[character.charCodeAt(0)] = value;
  };

  classes.fill(SEPARATOR, 0, 0x80);
  classes.fill(LETTER, 0xc0);
  assign("\u00A0«»×÷", SEPARATOR);
  assign("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz", LETTER);
  assign("0123456789", DIGIT);
  assign("_", CONNECTOR);
  assign(",;", MID_NUMBER);
  assign(".'", MID_WORD);

  if (countWordsWithSegmenter("a:b") === 1) assign(":", MID_LETTER);

  return classes;
}

function classifyCharacter(code: number): number {
  if (code < CHARACTER_CLASSES.length) return CHARACTER_CLASSES[code];

  switch (code) {
    case 0x2018: // ‘
    case 0x2019: // ’
      return MID_WORD;
    case 0x2013: // –
    case 0x2014: // —
    case 0x201c: // “
    case 0x201d: // ”
    case 0x2022: // •
    case 0x2026: // …
      return SEPARATOR;
    default:
      return UNKNOWN;
  }
}

/**
 * Gives the same count as `Intl.Segmenter` with `{ granularity: "word" }`,
 * but doesn't allocate anything for common characters.
 *
 * Lines with any other character (e.g. emoji or Chinese) go to the segmenter.
 * That's safe to do per line, as words can never span a line break.
 */
export function getWordCount(text: string): number {
  let count = 0;
  let lineStart = 0;
  let lineCount = 0;
  let previous = SEPARATOR;
  let wordCounted = false;

  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    let current = classifyCharacter(code);

    if (current === LETTER && previous === LETTER) continue;

    if (current === UNKNOWN) {
      const lineBreak = text.indexOf(
        "\n",
        Math.max(index, lineStart + MIN_SEGMENTER_LENGTH),
      );
      const end = lineBreak === -1 ? text.length : lineBreak;
      count += countWordsWithSegmenter(text.slice(lineStart, end));
      lineCount = 0;
      index = end - 1;
      previous = SEPARATOR;
      continue;
    }

    if (code === LINE_FEED) {
      count += lineCount;
      lineCount = 0;
      lineStart = index + 1;
    }

    if (current >= MID_LETTER) {
      const next = classifyCharacter(text.charCodeAt(index + 1));
      const joinsLetters =
        current !== MID_NUMBER && previous === LETTER && next === LETTER;
      const joinsDigits =
        current !== MID_LETTER && previous === DIGIT && next === DIGIT;
      if (joinsLetters || joinsDigits) continue;
      current = SEPARATOR;
    }

    if (current === SEPARATOR) {
      wordCounted = false;
    } else if (
      !wordCounted &&
      (current !== CONNECTOR || previous === CONNECTOR)
    ) {
      wordCounted = true;
      lineCount += 1;
    }
    previous = current;
  }

  return count + lineCount;
}

export function getByteSize(text: string): number {
  let bytes = 0;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.codePointAt(index) ?? 0;
    if (code < 0x80) bytes += 1;
    else if (code < 0x800) bytes += 2;
    else if (code > 0xffff) {
      bytes += 4;
      index += 1;
    } else {
      bytes += 3;
    }
  }
  return bytes;
}
