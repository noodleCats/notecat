export const aboutDialogState = $state({ open: false });

export function openAboutDialog() {
  aboutDialogState.open = true;
}

export function closeAboutDialog() {
  aboutDialogState.open = false;
}
