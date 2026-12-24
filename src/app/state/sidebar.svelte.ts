import { innerWidth } from "svelte/reactivity/window";
import { variables } from "@/data/variables";
import { narrowLayout } from "./layout.svelte";

type SidebarVisibility = "visible" | "hidden";

export const MIN_SIDEBAR_WIDTH = 240;
const DEFAULT_SIDEBAR_WIDTH = MIN_SIDEBAR_WIDTH;

export function maxSidebarWidth(): number {
  const windowWidth = innerWidth.current ?? window.innerWidth;
  return Math.max(windowWidth * 0.5, MIN_SIDEBAR_WIDTH);
}

export function clampSidebarWidth(width: number): number {
  return Math.min(Math.max(width, MIN_SIDEBAR_WIDTH), maxSidebarWidth());
}

export const sidebarState = $state({
  /**
   * The width the user chose. Clamped on use rather than when the window
   * shrinks, so it comes back once the window is wide enough again
   */
  width: variables.sidebarWidth.get() ?? DEFAULT_SIDEBAR_WIDTH,
  visibility: variables.sidebarVisibility.get(),
  /**
   * Whether the sidebar is open over the editor in the narrow layout. Kept
   * apart from `visibility`, so a phone doesn't inherit the desktop choice
   */
  overlayOpen: false,
  trashOpen: false,
  searchQuery: "",
});

export function setSearchQuery(value: string) {
  sidebarState.searchQuery = value;
}

export function toggleTrashOpen() {
  sidebarState.trashOpen = !sidebarState.trashOpen;
}

export function setSidebarWidth(value: number) {
  sidebarState.width = value;
  variables.sidebarWidth.set(value);
}

export function setSidebarVisibility(value: SidebarVisibility) {
  sidebarState.visibility = value;
  variables.sidebarVisibility.set(value);
}

export function isSidebarShown(): boolean {
  return narrowLayout.current
    ? sidebarState.overlayOpen
    : sidebarState.visibility === "visible";
}

export function setSidebarOverlayOpen(value: boolean) {
  sidebarState.overlayOpen = value;
}

export function toggleSidebarVisibility() {
  if (narrowLayout.current) {
    setSidebarOverlayOpen(!sidebarState.overlayOpen);
    return;
  }
  setSidebarVisibility(
    sidebarState.visibility === "visible" ? "hidden" : "visible",
  );
}
