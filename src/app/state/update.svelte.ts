export const updateState = $state<{
  /** Switches to the new version and reloads, or `null` when up to date */
  apply: (() => void) | null;
}>({ apply: null });
