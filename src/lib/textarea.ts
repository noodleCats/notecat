import type { TextRange } from "@/lib/search";

function measureRange(text: Text, { start, end }: TextRange): DOMRect[] {
  const range = document.createRange();
  range.setStart(text, Math.min(start, text.length));
  range.setEnd(text, Math.min(end, text.length));
  return [...range.getClientRects()];
}

function relativeTo(origin: DOMRect, rect: DOMRect): DOMRect {
  return new DOMRect(
    rect.x - origin.x,
    rect.y - origin.y,
    rect.width,
    rect.height,
  );
}

/**
 * Gets the position of a range of text relative to the textarea, with one
 * rectangle per line. Textareas don't expose this, so it's measured on a
 * temporary copy with the same text and styles
 */
export function getTextRects(
  textarea: HTMLTextAreaElement,
  range: TextRange,
): DOMRect[] {
  const text = document.createTextNode(textarea.value);
  const copy = document.createElement("div");
  copy.className = textarea.className;
  copy.append(text);
  textarea.after(copy);

  const origin = copy.getBoundingClientRect();
  const rects = measureRange(text, range).map((rect) =>
    relativeTo(origin, rect),
  );

  copy.remove();
  return rects;
}
