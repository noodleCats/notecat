export const notesPanelState = $state({
  /** Whether the note list is open above the dock */
  open: false,
  trashOpen: false,
  searchQuery: "",
});

export function setSearchQuery(value: string) {
  notesPanelState.searchQuery = value;
}

export function toggleTrashOpen() {
  notesPanelState.trashOpen = !notesPanelState.trashOpen;
}

export function setNotesPanelOpen(value: boolean) {
  notesPanelState.open = value;
}
