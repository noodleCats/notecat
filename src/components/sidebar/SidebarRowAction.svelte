<script lang="ts">
  import type { Snippet } from "svelte";

  interface Props {
    /** Names the action for tooltips and screen readers */
    label: string;
    danger?: boolean;
    onclick: (event: MouseEvent) => void;
    children: Snippet;
  }

  let { label, danger = false, onclick, children }: Props = $props();
</script>

<!-- Left out of the Tab order, as keyboard users act on the row itself -->
<button
  type="button"
  class={[
    "cursor-pointer rounded-sm px-1 py-0.5 text-icon transition-colors motion-reduce:transition-none",
    "hover-none:-my-1.5 hover-none:px-2 hover-none:py-1.5",
    danger
      ? "hover:text-danger-hover focus-visible:text-danger-hover"
      : "hover:text-icon-hover focus-visible:text-icon-hover",
  ]}
  title={label}
  aria-label={label}
  tabindex="-1"
  {onclick}
>
  {@render children()}
</button>
