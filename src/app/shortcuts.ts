import {
  closeActiveNote,
  createNoteAndFocus,
  openQuickSwitcher,
  returnToNote,
  toggleMonospace,
  toggleSidebar,
} from "./commands";
import { dialogState } from "./state/dialog.svelte";
import { menuState } from "./state/menu.svelte";
import type { Shortcut } from "@/types/shortcut";
import { isComposing, matchesShortcut } from "@/lib/keyboard";

let shortcuts: Shortcut[] = [];
let listening = false;

function onKeydown(event: KeyboardEvent) {
  // if a component inside the app has already handled a key,
  // the global shortcuts leave it alone
  //
  // any future component that handles keys with `onkeydown` and
  // calls `preventDefault()` gets this for free
  if (event.defaultPrevented || isComposing(event)) return;

  for (const shortcut of shortcuts) {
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

function registerShortcut(def: Shortcut): () => void {
  shortcuts.push(def);
  startListening();

  return () => {
    shortcuts = shortcuts.filter((shortcut) => shortcut !== def);
    if (shortcuts.length === 0) stopListening();
  };
}

export function getAllShortcuts(): Shortcut[] {
  return shortcuts;
}

export function registerAppShortcuts(): () => void {
  const unregisterShortcuts = [
    registerShortcut({
      key: "B",
      description: "Toggle sidebar",
      ctrl: true,
      action: toggleSidebar,
    }),
    registerShortcut({
      key: "K",
      description: "Search notes",
      ctrl: true,
      action: openQuickSwitcher,
    }),
    registerShortcut({
      key: "M",
      description: "Toggle monospace font",
      ctrl: true,
      action: toggleMonospace,
    }),
    registerShortcut({
      key: "N",
      description: "New note",
      alt: true,
      action: createNoteAndFocus,
    }),
    registerShortcut({
      key: "W",
      description: "Close note",
      alt: true,
      action: closeActiveNote,
    }),
    // Anything that uses Escape itself (a dialog, a menu, clearing a search)
    // gets it first, so this only runs when nothing else did
    registerShortcut({
      key: "Escape",
      description: "Return to note",
      action: returnToNote,
      // Escape's default is what closes a dialog
      preventDefault: false,
    }),
  ];

  return () => unregisterShortcuts.forEach((unregister) => unregister());
}
