import { MediaQuery } from "svelte/reactivity";

const RESIZE_END_MS = 100;

/**
 * Without a precise pointer there's likely an on-screen keyboard, which
 * focusing a text field would bring up
 */
export const finePointer = new MediaQuery("(pointer: fine)");

/**
 * A device that likely has no keyboard, too narrow for the theme switch to
 * share a row in the menu (the `max-[27rem]:` variant)
 */
export const touchPhone = new MediaQuery(
  "(width < 27rem) and (not (any-pointer: fine))",
);

export function disableTransitionsOnResize(): () => void {
  const root = document.documentElement;
  let width = window.innerWidth;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function onresize() {
    if (window.innerWidth === width) return;
    width = window.innerWidth;

    root.classList.add("resizing");
    clearTimeout(timer);
    timer = setTimeout(() => root.classList.remove("resizing"), RESIZE_END_MS);
  }

  window.addEventListener("resize", onresize);
  return () => {
    window.removeEventListener("resize", onresize);
    clearTimeout(timer);
    root.classList.remove("resizing");
  };
}
