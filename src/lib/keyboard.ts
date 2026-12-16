import type { ShortcutKeys } from "@/types/shortcut";

/** The shortcut as shown to the user, e.g. "Ctrl+B" */
export function formatShortcut({
  key,
  ctrl,
  alt,
  shift,
}: ShortcutKeys): string {
  return [ctrl && "Ctrl", alt && "Alt", shift && "Shift", key]
    .filter(Boolean)
    .join("+");
}

/** The shortcut in `aria-keyshortcuts` syntax, e.g. "Control+B" */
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
 * The key a shortcut should compare against.
 *
 * `event.key` is the character the layout produced, so it is used when it's a
 * Latin letter, and AZERTY or Dvorak users get the letter printed on the key.
 *
 * Otherwise, it falls back to the physical key, which covers:
 * - non-Latin layouts, where Ctrl+K gives "л"
 * - macOS, where Option+N gives "Dead" and Option+W gives "∑"
 *
 * Lowercasing covers Caps Lock, which turns Ctrl+B into "B".
 */
export function shortcutKey(
  event: Pick<KeyboardEvent, "key" | "code">,
): string {
  const key = event.key.toLowerCase();
  if (/^[a-z]$/u.test(key)) return key;

  const physical = /^Key([A-Z])$/u.exec(event.code);
  return physical ? physical[1].toLowerCase() : key;
}

export function matchesShortcut(
  event: Pick<
    KeyboardEvent,
    "key" | "code" | "ctrlKey" | "altKey" | "shiftKey"
  >,
  { key, ctrl, alt, shift }: ShortcutKeys,
): boolean {
  return (
    shortcutKey(event) === key.toLowerCase() &&
    !!ctrl === event.ctrlKey &&
    !!alt === event.altKey &&
    !!shift === event.shiftKey
  );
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
