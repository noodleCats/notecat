const START_DISTANCE = 5;
/** How close to the top or bottom the mouse has to be to scroll */
const EDGE_SIZE = 48;
const MAX_SCROLL_SPEED = 0.8;
const MAX_FRAME_MS = 50;

interface DragHandlers {
  onstart: () => void;
  /** Called when the mouse moves, or when the content scrolls under it */
  onmove: (y: number) => void;
  onend: (dropped: boolean) => void;
}

/** Ending a drag also fires a click, which would activate what's under it */
function ignoreNextClick() {
  const ignoring = new AbortController();
  window.addEventListener(
    "click",
    (event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    { capture: true, signal: ignoring.signal },
  );
  setTimeout(() => ignoring.abort());
}

/**
 * Tracks a vertical mouse drag, and scrolls when the mouse gets close to the
 * top or bottom of the scroller. Returns a function that cancels the drag
 */
export function trackDrag(
  press: PointerEvent,
  scroller: HTMLElement,
  { onstart, onmove, onend }: DragHandlers,
): () => void {
  const listeners = new AbortController();
  const { signal } = listeners;

  let state: "pressed" | "dragging" | "ended" = "pressed";
  let y = press.clientY;
  let frame = 0;
  let lastFrameTime = 0;

  function start() {
    state = "dragging";
    document.documentElement.classList.add("dragging");
    lastFrameTime = performance.now();
    frame = requestAnimationFrame(scrollAtEdges);
    onstart();
  }

  function end(dropped: boolean) {
    if (state !== "dragging") return;
    state = "ended";
    document.documentElement.classList.remove("dragging");
    cancelAnimationFrame(frame);
    onend(dropped);
  }

  function release(dropped: boolean) {
    listeners.abort();
    if (state !== "pressed") ignoreNextClick();
    end(dropped);
  }

  function scrollAtEdges(time: number) {
    const elapsed = Math.min(Math.max(time - lastFrameTime, 0), MAX_FRAME_MS);
    lastFrameTime = time;
    frame = requestAnimationFrame(scrollAtEdges);

    const { top, bottom } = scroller.getBoundingClientRect();
    // Only scroll in the direction of the drag. Otherwise, picking something up
    // near an edge would scroll right away
    const depth =
      y < press.clientY
        ? Math.min(y - (top + EDGE_SIZE), 0)
        : Math.max(y - (bottom - EDGE_SIZE), 0);
    const speed = Math.max(-1, Math.min(depth / EDGE_SIZE, 1));

    const before = scroller.scrollTop;
    scroller.scrollTop += speed * MAX_SCROLL_SPEED * elapsed;
    if (scroller.scrollTop !== before) onmove(y);
  }

  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerId !== press.pointerId) return;
      if ((event.buttons & 1) === 0) {
        // The button was released outside of the page, e.g. over another window
        release(false);
        return;
      }

      y = event.clientY;
      if (state === "pressed" && Math.abs(y - press.clientY) >= START_DISTANCE)
        start();
      if (state === "dragging") onmove(y);
    },
    { signal },
  );
  window.addEventListener("pointerup", () => release(true), { signal });
  window.addEventListener("pointercancel", () => release(false), { signal });
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || state !== "dragging") return;
      event.preventDefault();
      event.stopPropagation();
      end(false);
    },
    { capture: true, signal },
  );
  scroller.addEventListener(
    "scroll",
    () => {
      if (state === "dragging") onmove(y);
    },
    { signal },
  );

  return () => {
    if (state === "pressed") listeners.abort();
    end(false);
  };
}

/**
 * Finds the index where something at `top` would fit best in a list of rows. An
 * index of `rowSpace.length` means after the last row.
 *
 * `start` is the top of the first row, and `rowSpace` has the height of each
 * row including the gap after it
 */
export function nearestPlace(
  top: number,
  start: number,
  rowSpace: number[],
): number {
  let place = 0;
  let placeTop = start;
  for (const space of rowSpace) {
    if (top < placeTop + space / 2) break;
    placeTop += space;
    place += 1;
  }
  return place;
}
