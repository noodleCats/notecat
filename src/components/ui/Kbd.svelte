<script lang="ts">
  import type { ShortcutKeys } from "@/types/shortcut";

  interface Props extends ShortcutKeys {
    disabled?: boolean;
    /** Lightens the keys, for when the control showing them is hovered or focused */
    highlighted?: boolean;
    /**
     * For keys that are content themselves, not a hint on a control. Shows them
     * on touch-only devices and to screen readers, which otherwise skip them
     */
    standalone?: boolean;
  }

  let { key, ctrl, alt, shift, disabled, highlighted, standalone }: Props =
    $props();
</script>

{#snippet kbd(text: string)}
  <kbd
    class={[
      "min-w-[1.5em] rounded-md px-1 py-0.5 text-center font-sans text-sm shadow-md [transition:inherit]",
      disabled
        ? "bg-inherit text-text-disabled"
        : [
            "text-text-secondary",
            highlighted ? "bg-bg-button-hover" : "bg-bg-button",
          ],
    ]}>{text}</kbd
  >
{/snippet}

{#snippet plus()}
  <span class={disabled ? "text-text-disabled" : "text-text-secondary"}>+</span>
{/snippet}

<span
  class={[
    "flex items-center gap-0.5 [transition:inherit]",
    !standalone && "not-any-pointer-fine:hidden",
  ]}
  aria-hidden={!standalone}
>
  {#if ctrl}
    {@render kbd("Ctrl")}
    {@render plus()}
  {/if}

  {#if alt}
    {@render kbd("Alt")}
    {@render plus()}
  {/if}

  {#if shift}
    {@render kbd("Shift")}
    {@render plus()}
  {/if}

  {@render kbd(key)}
</span>
