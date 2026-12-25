<script lang="ts">
  import { onMount, tick, type Snippet } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";
  import { scale } from "svelte/transition";
  import { cubicOut } from "svelte/easing";
  import { getMenubarContext } from "./context";

  interface Props {
    /** Names the trigger button, and identifies the menu in the menubar */
    label: string;
    /** Shown on the trigger button instead of the label */
    trigger?: Snippet;
    children: Snippet;
  }

  let { label, trigger, children }: Props = $props();

  const menubar = getMenubarContext();
  const open = $derived(menubar.open === label);

  onMount(() => menubar.register(label));

  let menu = $state<HTMLDivElement>();

  const duration = () => (prefersReducedMotion.current ? 0 : 120);

  async function onclick(event: MouseEvent) {
    const opening = !open;
    menubar.toggle(label);
    // Safari doesn't focus buttons on click, and the menubar's keys need focus
    (event.currentTarget as HTMLElement).focus();

    // Enter and Space also fire `click`, with no clicks counted. Keyboard users
    // land on the first item; mouse users start with nothing highlighted
    if (opening && event.detail === 0) {
      await tick();
      menu?.querySelector<HTMLElement>('[role^="menuitem"]')?.focus();
    }
  }

  // A tap fires its hover events just before `click`, so switching
  // here would let that click toggle the menu it just opened closed again
  function onpointerenter(event: PointerEvent) {
    if (event.pointerType !== "mouse") return;
    if (menubar.open !== null && !open) {
      menubar.show(label);
      // Focus was in the menu that just closed, so keep it in the menubar
      (event.currentTarget as HTMLElement).focus();
    }
  }

  // The rest of the keyboard navigation lives in `Menubar`, which sees every menu
</script>

<!-- Not positioned, so the menu centers on the dock rather than its trigger -->
<div data-menu={label}>
  <button
    type="button"
    role="menuitem"
    tabindex={menubar.tabStop === label ? 0 : -1}
    class={[
      "flex size-10 items-center justify-center rounded-xl border-none bg-none text-primary",
      "hover:cursor-pointer hover:bg-surface-hover focus-visible:bg-surface-hover",
      open && "cursor-pointer bg-surface-hover",
    ]}
    title={trigger && label}
    aria-label={trigger && label}
    aria-haspopup="menu"
    aria-expanded={open}
    {onclick}
    {onpointerenter}
  >
    {#if trigger}
      {@render trigger()}
    {:else}
      {label}
    {/if}
  </button>

  {#if open}
    <!-- Focusable so focus has somewhere to rest between items -->
    <div
      bind:this={menu}
      role="menu"
      aria-label={label}
      tabindex="-1"
      class="group/menu absolute bottom-full left-1/2 z-10 mb-2 grid max-h-[calc(100dvh-7rem)] w-max max-w-[calc(100%-1.5rem)] origin-bottom -translate-x-1/2 grid-cols-2 overflow-y-auto rounded-2xl border border-default bg-surface text-base shadow-md outline-none max-[23rem]:text-sm sm:grid-cols-[repeat(3,auto)] sm:grid-rows-[auto_1fr]"
      in:scale={{
        start: 0.975,
        opacity: 1,
        duration: duration(),
        easing: cubicOut,
      }}
    >
      {@render children()}
    </div>
  {/if}
</div>
