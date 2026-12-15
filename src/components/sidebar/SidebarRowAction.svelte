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
  class:danger
  title={label}
  aria-label={label}
  tabindex="-1"
  {onclick}
>
  {@render children()}
</button>

<style>
  button {
    cursor: pointer;
    border-radius: var(--radius-sm);
    padding: 0.125rem 0.25rem;
    color: var(--color-icon);
    transition: color var(--default-transition-duration);

    &:is(:hover, :focus-visible) {
      color: var(--color-icon-hover);
    }

    &.danger:is(:hover, :focus-visible) {
      color: var(--color-danger-hover);
    }
  }

  /* A larger tap target that doesn't make the row taller */
  @media (hover: none) {
    button {
      padding: 0.375rem 0.5rem;
      margin-block: -0.375rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    button {
      transition: none;
    }
  }
</style>
