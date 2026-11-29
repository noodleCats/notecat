import { MediaQuery } from "svelte/reactivity";

/**
 * Below Tailwind's `md` breakpoint (the `max-md:` variant), the sidebar
 * floats over the editor instead of sitting beside it
 */
export const narrowLayout = new MediaQuery("(width < 48rem)");
