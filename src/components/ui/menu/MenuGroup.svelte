<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ClassValue } from "svelte/elements";

  interface Props {
    /** Names the group for screen readers */
    label: string;
    class?: ClassValue;
    children: Snippet;
  }

  let { label, class: className, children }: Props = $props();
</script>

<div
  role="group"
  aria-label={label}
  class={["min-w-0 border-default p-2 max-[23rem]:p-1", className]}
>
  {@render children()}
</div>
