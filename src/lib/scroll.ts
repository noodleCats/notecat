/** Scrolling back less than this doesn't count as changing direction */
const TURN_DISTANCE = 32;

/** Keeps track of whether something is being scrolled down */
export function createScrollDirection() {
  let down = false;
  /** The furthest position reached in the current direction */
  let furthest = 0;

  function reset(top: number) {
    down = false;
    furthest = top;
  }

  function update(top: number, maxTop: number): boolean {
    const atEitherEnd = top <= 0 || top >= maxTop - 1;
    if (atEitherEnd) {
      reset(top);
      return down;
    }

    const distanceBack = down ? furthest - top : top - furthest;
    const turned = distanceBack >= TURN_DISTANCE;

    if (turned) down = !down;
    if (turned || distanceBack < 0) furthest = top;
    return down;
  }

  return { reset, update };
}
