import { prefersReducedMotion } from "svelte/motion";

const DURATION_MS = 250;
// Matches Svelte's `cubicOut`
const EASING = "cubic-bezier(0.33, 1, 0.68, 1)";

export function createSlide(
  getElements: (scroller: HTMLElement) => HTMLElement[],
) {
  const before = new Map<HTMLElement, number>();
  let frame: number | null = null;
  let animations: Animation[] = [];

  /**
   * Call this right before the elements move. The animation starts on the next
   * frame, since moving focus can scroll the list first
   */
  function prepare(scroller: HTMLElement) {
    for (const element of getElements(scroller))
      // Keep the position from an earlier call, as that's what's on screen
      if (!before.has(element))
        before.set(element, element.getBoundingClientRect().top);

    frame ??= requestAnimationFrame(() => play(scroller));
  }

  /**
   * Starts the animation now instead of on the next frame. `raised` is shown
   * above the other elements
   */
  function play(scroller: HTMLElement, raised?: HTMLElement) {
    if (frame === null) return;
    cancelAnimationFrame(frame);
    frame = null;

    // Running animations would throw off the new positions measured below
    for (const animation of animations) animation.cancel();
    animations = [];

    if (scroller.isConnected && !prefersReducedMotion.current)
      animate(scroller, raised);
    before.clear();
  }

  function animate(scroller: HTMLElement, raised?: HTMLElement) {
    const view = scroller.getBoundingClientRect();
    const moves: { element: HTMLElement; distance: number }[] = [];

    for (const element of getElements(scroller)) {
      const { top, height } = element.getBoundingClientRect();
      const from = before.get(element);

      if (from === undefined) {
        animations.push(
          element.animate(
            { opacity: [0, 1] },
            { duration: DURATION_MS, easing: EASING },
          ),
        );
        continue;
      }

      const passesView =
        Math.max(from, top) + height > view.top &&
        Math.min(from, top) < view.bottom;
      if (from !== top && passesView)
        moves.push({ element, distance: from - top });
    }

    const furthest = Math.max(
      ...moves.map(({ distance }) => Math.abs(distance)),
    );
    for (const { element, distance } of moves) {
      // The element that moved the furthest is usually the one the user moved,
      // so it goes above the ones that only made room for it
      const isRaised = raised
        ? element === raised
        : Math.abs(distance) === furthest;
      const zIndex = isRaised ? 1 : 0;
      animations.push(
        element.animate(
          {
            translate: [`0 ${distance}px`, "0 0"],
            zIndex: [zIndex, zIndex],
          },
          { duration: DURATION_MS, easing: EASING },
        ),
      );
    }
  }

  return { prepare, play };
}
