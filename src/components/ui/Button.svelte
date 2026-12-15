<script lang="ts">
  import type { Snippet } from "svelte";
  import type { ClassValue, HTMLButtonAttributes } from "svelte/elements";

  interface Props extends Omit<HTMLButtonAttributes, "class" | "children"> {
    /** "ghost" has no surface until hovered, and leaves its text color to `class` */
    variant?: "default" | "danger" | "ghost";
    size?: "sm" | "md";
    /** For layout and, on "ghost", text color. The rest is set here */
    class?: ClassValue;
    children: Snippet;
  }

  let {
    type = "button",
    variant = "default",
    size = "md",
    class: className,
    children,
    ...rest
  }: Props = $props();

  let button: HTMLButtonElement;

  export function focus() {
    button.focus();
  }

  const variants = {
    default:
      "border border-border bg-bg-button text-text transition hover:bg-bg-button-hover motion-safe:active:scale-96",
    danger:
      "border border-danger-border bg-danger text-neutral-50 transition hover:bg-danger-hover motion-safe:active:scale-96",
    ghost: "transition-colors hover:bg-bg-sidebar-hover",
  };

  const sizes = {
    sm: "gap-1.5 rounded-md px-2 py-1 text-sm",
    md: "gap-2 rounded-lg px-3 py-2",
  };
</script>

<button
  bind:this={button}
  {type}
  class={[
    "flex min-w-max cursor-pointer items-center justify-center",
    variants[variant],
    sizes[size],
    className,
  ]}
  {...rest}
>
  {@render children()}
</button>
