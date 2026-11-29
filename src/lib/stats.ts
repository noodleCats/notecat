import { countGraphemes } from "unicode-segmenter/grapheme";

const wordSegmenter = new Intl.Segmenter(undefined, { granularity: "word" });
const EMOJI_REGEX = /\p{Extended_Pictographic}/u;

export function getCharacterCount(text: string): number {
  return countGraphemes(text);
}

export function getWordCount(text: string): number {
  let count = 0;
  for (const { segment, isWordLike } of wordSegmenter.segment(text)) {
    if (isWordLike || EMOJI_REGEX.test(segment)) count += 1;
  }
  return count;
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
