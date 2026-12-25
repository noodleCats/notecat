<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ClassValue, HTMLAnchorAttributes } from "svelte/elements";

  // `target` and `rel` are set here, as these links always leave the app
  interface Props extends Omit<
    HTMLAnchorAttributes,
    "class" | "children" | "href" | "target" | "rel"
  > {
    href: string;
    /** For text size and color, which are otherwise inherited */
    class?: ClassValue;
    children: Snippet;
  }

  let { href, class: className, children, ...rest }: Props = $props();
</script>

<a
  {href}
  target="_blank"
  rel="noopener noreferrer"
  class={[
    "rounded-sm underline decoration-(--text-color-tertiary) underline-offset-2 transition-colors hover:text-primary hover:decoration-(--text-color-primary)",
    className,
  ]}
  {...rest}>{@render children()}</a
>
