import type { ShortcutKeys } from "@/types/shortcut";

/** Formats keys for `aria-keyshortcuts`, e.g. "Control+Shift+K" */
export function toAriaKeyshortcuts({
  key,
  ctrl,
  alt,
  shift,
}: ShortcutKeys): string {
  return [ctrl && "Control", alt && "Alt", shift && "Shift", key]
    .filter(Boolean)
    .join("+");
}

/**
 * Whether a key press belongs to an IME composition (e.g. picking a
 * Japanese or Chinese candidate), in which case the IME owns it and Enter,
 * Escape and the arrow keys must not trigger the app's own handling
 *
 * Safari fires the keydown that commits a composition after
 * `compositionend`, so `isComposing` is already false; its `keyCode` of 229
 * still marks it as an IME key press
 */
export function isComposing(event: KeyboardEvent): boolean {
  return event.isComposing || event.keyCode === 229;
}
