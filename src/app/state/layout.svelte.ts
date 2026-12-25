import { MediaQuery } from "svelte/reactivity";

const RESIZE_END_MS = 100;

/**
 * Below Tailwind's `md` breakpoint (the `max-md:` variant), the sidebar
 * floats over the editor instead of sitting beside it
 */
export const narrowLayout = new MediaQuery("(width < 48rem)");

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
