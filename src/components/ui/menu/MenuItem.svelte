<script lang="ts">
  import type { Snippet } from "svelte";
  import Check from "@lucide/svelte/icons/check";
  import { toAriaKeyshortcuts } from "@/lib/keyboard";
  import type { ShortcutKeys } from "@/types/shortcut";
  import Kbd from "@/components/ui/Kbd.svelte";
  import { getMenubarContext } from "./context";
  import { blurOnPointerLeave, focusOnPointerMove } from "./hover";

  interface Props {
    onclick: () => void | Promise<void>;
    shortcut?: ShortcutKeys;
    disabled?: boolean;
    checked?: boolean;
    children: Snippet;
  }

  let { onclick, shortcut, disabled, checked, children }: Props = $props();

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
    flex w-full items-center justify-between gap-4 rounded-lg border-none
    bg-none px-2 py-1.5 whitespace-nowrap text-text
    not-aria-disabled:hover:cursor-pointer focus:bg-bg-sidebar-hover
    aria-disabled:cursor-not-allowed aria-disabled:text-text-disabled
  "
  aria-disabled={disabled}
  onclick={onItemClick}
  onpointermove={(event) => focusOnPointerMove(event, disabled)}
  onpointerleave={blurOnPointerLeave}
  onfocus={() => (focused = true)}
  onblur={() => (focused = false)}
>
  <span class="relative group-has-[[role=menuitemcheckbox]]/menu:pl-6">
    {#if checked}
      <span class="absolute inset-y-0 left-0 flex items-center text-icon">
        <Check size={16} />
      </span>
    {/if}
    {@render children()}
  </span>
  {#if shortcut}
    <Kbd {...shortcut} {disabled} highlighted={focused} />
  {/if}
</button>
