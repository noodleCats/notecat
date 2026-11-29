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
