import { innerWidth } from "svelte/reactivity/window";
import { variables } from "@/data/variables";
import { narrowLayout } from "./layout.svelte";

type SidebarVisibility = "visible" | "hidden";

const SIDEBAR_WIDTH_STORAGE_KEY = "sidebar-width";
const SIDEBAR_VISIBILITY_STORAGE_KEY = "sidebar-visibility";

export const MIN_SIDEBAR_WIDTH = 240;
const DEFAULT_SIDEBAR_WIDTH = MIN_SIDEBAR_WIDTH;

export function maxSidebarWidth(): number {
  const windowWidth = innerWidth.current ?? window.innerWidth;
  return Math.max(windowWidth * 0.5, MIN_SIDEBAR_WIDTH);
}

export function clampSidebarWidth(width: number): number {
  return Math.min(Math.max(width, MIN_SIDEBAR_WIDTH), maxSidebarWidth());
}

function convertToWidth(value: string | null): number {
  if (value === null) return DEFAULT_SIDEBAR_WIDTH;
  const parsedWidth = Number(value);
  if (!Number.isFinite(parsedWidth) || parsedWidth <= 0)
    return DEFAULT_SIDEBAR_WIDTH;
  return parsedWidth;
}

function convertToVisibility(value: string | null): SidebarVisibility {
  if (value !== "hidden") return "visible";
  return "hidden";
}

export const sidebarState = $state({
  /**
   * The width the user chose. Clamped on use rather than when the window
   * shrinks, so it comes back once the window is wide enough again
   */
  width: convertToWidth(variables.local.get(SIDEBAR_WIDTH_STORAGE_KEY)),
  visibility: convertToVisibility(
    variables.session.get(SIDEBAR_VISIBILITY_STORAGE_KEY),
  ),
  /**
   * Whether the sidebar is open over the editor in the narrow layout. Kept
   * apart from `visibility`, so a phone doesn't inherit the desktop choice
   */
  overlayOpen: false,
  trashOpen: false,
  /** Filters the note list; not persisted */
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
  variables.local.set(SIDEBAR_WIDTH_STORAGE_KEY, sidebarState.width.toString());
}

export function setSidebarVisibility(value: SidebarVisibility) {
  sidebarState.visibility = value;
  variables.session.set(
    SIDEBAR_VISIBILITY_STORAGE_KEY,
    sidebarState.visibility,
  );
}

/** Whether the sidebar is showing, in whichever layout is current */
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
