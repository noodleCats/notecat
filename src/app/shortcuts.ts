import { closeActiveNote, createNoteAndFocus } from "./commands/notes";
import {
  openQuickSwitcher,
  returnToNote,
  toggleMarkdownPreview,
  toggleMonospace,
  toggleNotesPanel,
  toggleSpellcheck,
} from "./commands/view";
import { dialogState } from "./state/dialog.svelte";
import { menuState } from "./state/menu.svelte";
import type { Shortcut } from "@/types/shortcut";
import { isComposing, matchesShortcut } from "@/lib/keyboard";

export const shortcuts = {
  new: {
    key: "N",
    description: "New note",
    alt: true,
    action: createNoteAndFocus,
  },
  close: {
    key: "W",
    description: "Close note",
    alt: true,
    action: closeActiveNote,
  },
  markdownPreview: {
    key: "P",
    description: "Toggle Markdown preview",
    alt: true,
    action: toggleMarkdownPreview,
  },
  monospace: {
    key: "M",
    description: "Toggle monospace font",
    alt: true,
    action: toggleMonospace,
  },
  spellcheck: {
    key: "S",
    description: "Toggle spellcheck",
    alt: true,
    action: toggleSpellcheck,
  },
  notesPanel: {
    key: "B",
    description: "Open note list",
    ctrl: true,
    action: toggleNotesPanel,
  },
  search: {
    key: "K",
    description: "Search notes",
    ctrl: true,
    action: openQuickSwitcher,
  },
  // Anything that uses Escape itself (a dialog, a menu, clearing a search)
  // gets it first, so this only runs when nothing else did
  return: {
    key: "Escape",
    description: "Return to note",
    action: returnToNote,
    // Escape's default is what closes a dialog
    preventDefault: false,
  },
} as const satisfies Record<string, Shortcut>;

let listening = false;

function onKeydown(event: KeyboardEvent) {
  // if a component inside the app has already handled a key,
  // the global shortcuts leave it alone
  //
  // any future component that handles keys with `onkeydown` and
  // calls `preventDefault()` gets this for free
  if (event.defaultPrevented || isComposing(event)) return;

  for (const shortcut of Object.values<Shortcut>(shortcuts)) {
    if (!matchesShortcut(event, shortcut)) continue;

    if (shortcut.preventDefault !== false) event.preventDefault();

    // Dialogs handle their own keys, and a shortcut mustn't act
    // behind a confirmation
    if (dialogState.open) return;

    // Like a desktop menubar, a shortcut closes an open menu and still runs
    menuState.open = null;

    shortcut.action(event);
    return;
  }
}

function startListening() {
  if (listening) return;
  document.addEventListener("keydown", onKeydown);
  listening = true;
}

function stopListening() {
  document.removeEventListener("keydown", onKeydown);
  listening = false;
}

export function registerAppShortcuts(): () => void {
  startListening();
  return stopListening;
}
