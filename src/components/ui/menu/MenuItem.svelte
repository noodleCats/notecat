<script lang="ts">
  import type { Component, Snippet } from "svelte";
  import { toAriaKeyshortcuts } from "@/lib/keyboard";
  import type { ShortcutKeys } from "@/types/shortcut";
  import Kbd from "@/components/ui/Kbd.svelte";
  import { getMenubarContext } from "./context";
  import { blurOnPointerLeave, focusOnPointerMove } from "./hover";

  interface Props {
    icon: Component<{ size?: number }>;
    onclick: () => void | Promise<void>;
    /** Only shown on wide screens */
    shortcut?: ShortcutKeys;
    disabled?: boolean;
    /** Makes the item a switch, which keeps the menu open when clicked */
    checked?: boolean;
    children: Snippet;
  }

  let {
    icon: Icon,
    onclick,
    shortcut,
    disabled,
    checked,
    children,
  }: Props = $props();

  const menubar = getMenubarContext();

  // Hovering focuses the item too (see `focusOnPointerMove`), so this covers both
  let focused = $state(false);

  async function onItemClick() {
    if (disabled) return;
    if (checked === undefined) menubar.close();
    await onclick();
  }
</script>

<!--
  `aria-disabled` rather than `disabled`, so arrow keys can still reach the item
  and screen readers announce it as unavailable
-->
<button
  type="button"
  role={checked === undefined ? "menuitem" : "menuitemcheckbox"}
  aria-checked={checked}
  aria-keyshortcuts={shortcut ? toAriaKeyshortcuts(shortcut) : undefined}
  tabindex="-1"
  class="
    group/item flex h-10 w-full items-center gap-3 rounded-lg border-none
    bg-none px-2.5 whitespace-nowrap not-aria-disabled:hover:cursor-pointer
    focus:bg-surface-hover
    aria-disabled:cursor-not-allowed aria-disabled:text-disabled
    max-[23rem]:gap-2 max-[23rem]:px-1.5
  "
  aria-disabled={disabled}
  onclick={onItemClick}
  onpointermove={(event) => focusOnPointerMove(event, disabled)}
  onpointerleave={blurOnPointerLeave}
  onfocus={() => (focused = true)}
  onblur={() => (focused = false)}
>
  <span
    class="shrink-0 text-icon group-aria-disabled/item:text-disabled"
    aria-hidden="true"><Icon size={18} /></span
  >
  {@render children()}
  {#if shortcut || checked !== undefined}
    <span class="ml-auto flex shrink-0 items-center gap-3">
      {#if shortcut}
        <span class="pl-2 max-md:hidden">
          <Kbd {...shortcut} {disabled} highlighted={focused} />
        </span>
      {/if}
      {#if checked !== undefined}
        <!-- High contrast modes drop the backgrounds, but show the borders -->
        <span
          class={[
            "flex h-4.5 w-7.5 rounded-full border border-transparent p-px transition-colors",
            checked ? "bg-inverse" : "bg-switch",
          ]}
        >
          <span
            class={[
              "size-3.5 rounded-full border border-transparent transition-[translate,background-color]",
              checked ? "translate-x-3 bg-base" : "bg-icon",
            ]}
          ></span>
        </span>
      {/if}
    </span>
  {/if}
</button>
