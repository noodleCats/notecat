// The pointer moves focus too, so mouse and keyboard share one highlight

/** A pointer event from a listener on an element, as Svelte types handlers */
type ItemPointerEvent = PointerEvent & { currentTarget: HTMLElement };

export function focusOnPointerMove(event: ItemPointerEvent, disabled = false) {
  const item = event.currentTarget;
  if (disabled) item.closest<HTMLElement>('[role="menu"]')?.focus();
  else if (document.activeElement !== item) item.focus();
}

/** Focuses the menu rather than blurring, so its keys keep working */
export function blurOnPointerLeave(event: ItemPointerEvent) {
  event.currentTarget.closest<HTMLElement>('[role="menu"]')?.focus();
}
