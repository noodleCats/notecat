import { notekeeper } from "../notekeeper.svelte";
import { editorState } from "./editor.svelte";
import { menuState } from "./menu.svelte";
import { notesPanelState } from "./panel.svelte";

const dockState = $state({
  scrollingDown: false,
  pointerNear: false,
  focused: false,
});

const inUse = $derived(
  dockState.pointerNear ||
    dockState.focused ||
    notesPanelState.open ||
    menuState.open !== null,
);

const hidden = $derived(
  editorState.previewing &&
    dockState.scrollingDown &&
    !inUse &&
    !notekeeper.failingToSave,
);

export function isDockHidden(): boolean {
  return hidden;
}

export function setScrollingDown(scrollingDown: boolean) {
  dockState.scrollingDown = scrollingDown;
  if (!scrollingDown) return;

  // Lets the dock hide again, even if the pointer or focus hasn't left it
  dockState.pointerNear = false;
  dockState.focused = false;
}

export function setPointerNearDock(near: boolean) {
  dockState.pointerNear = near;
}

export function setDockFocused(focused: boolean) {
  dockState.focused = focused;
}
