<script lang="ts">
  import type { Component, Snippet } from "svelte";
  import Check from "@lucide/svelte/icons/check";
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
    bg-none px-2.5 whitespace-nowrap text-primary not-aria-disabled:hover:cursor-pointer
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
  {#if checked !== undefined}
    <!-- Keeps its space, so checking an item doesn't resize the menu -->
    <span class={["shrink-0 text-icon", !checked && "invisible"]}>
      <Check size={16} />
    </span>
  {/if}
  {#if shortcut}
    <span class="ml-auto pl-2 max-md:hidden">
      <Kbd {...shortcut} {disabled} highlighted={focused} />
    </span>
  {/if}
</button>
