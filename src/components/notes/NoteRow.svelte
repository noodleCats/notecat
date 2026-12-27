<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLAttributes } from "svelte/elements";
  import Pin from "@lucide/svelte/icons/pin";
  import type { Timestamp } from "@/shared/timestamp";
  import type { TextRange } from "@/lib/search";
  import Highlight from "@/components/ui/Highlight.svelte";
  import RelativeTime from "@/components/ui/RelativeTime.svelte";

  interface Props extends HTMLAttributes<HTMLDivElement> {
    title: string;
    titleRanges?: TextRange[];
    preview?: string;
    previewRanges?: TextRange[];
    timestamp: Timestamp;
    /** Describes the timestamp in its tooltip, e.g. "Edited" */
    timestampLabel: string;
    active?: boolean;
    /** Shows a pin icon, for lists that don't group pinned notes */
    pinned?: boolean;
    /** Secondary rows (e.g. trashed notes) recede behind live ones */
    dimmed?: boolean;
    /** `NoteRowAction`s, revealed on hover/focus in place of the timestamp */
    actions: Snippet;
    held?: boolean;
    heldIcon?: Snippet;
  }

  let {
    title,
    titleRanges,
    preview,
    previewRanges,
    timestamp,
    timestampLabel,
    active = false,
    pinned = false,
    dimmed = false,
    actions,
    held = false,
    heldIcon,
    class: className,
    ...rest
  }: Props = $props();
</script>

<div
  {...rest}
  class={[
    "row rounded-md p-2.5 transition-[background-color,box-shadow]",
    // Backgrounds must be opaque, since rows can overlap while they move
    held
      ? "z-3 bg-surface-hover shadow-lg ring-1 shadow-black/30 ring-(--border-color-default)"
      : active
        ? "bg-active"
        : "bg-surface hover:bg-hover focus-visible:bg-hover has-focus-visible:bg-hover",
    className,
  ]}
>
  <div class="flex items-center gap-2">
    {#if held}
      {@render heldIcon?.()}
    {/if}
    <p
      class={[
        "min-w-0 flex-1 truncate",
        dimmed ? "text-sm text-secondary" : "text-primary",
        !title && "text-secondary",
        active && "font-semibold",
      ]}
    >
      {#if title}
        <Highlight text={title} ranges={titleRanges} />
      {:else}
        Untitled
      {/if}
    </p>
    <!-- Timestamp and actions share one slot, so hovering never reflows.
    It fits two actions, so they don't cover the title -->
    <div class="relative flex min-w-11 shrink-0 items-center justify-end">
      <div class="age flex items-center gap-1.5">
        {#if pinned}
          <span class="flex text-icon" role="img" aria-label="Pinned">
            <Pin size={12} class="fill-current" />
          </span>
        {/if}
        <RelativeTime
          {timestamp}
          label={timestampLabel}
          short
          class="text-xs text-tertiary tabular-nums"
        />
      </div>
      {#if !held}
        <div class="actions absolute right-0 flex">
          {@render actions()}
        </div>
      {/if}
    </div>
  </div>
  {#if preview}
    <p
      class={[
        "mt-0.5 truncate",
        dimmed ? "text-xs text-tertiary" : "text-sm text-secondary",
      ]}
    >
      <Highlight text={preview} ranges={previewRanges} />
    </p>
  {/if}
</div>

<style>
  .age,
  .actions {
    transition: opacity var(--default-transition-duration);
  }

  .actions {
    opacity: 0;
    margin-right: -0.25rem;
  }

  /* Not :focus-within, as a clicked action keeps focus after the mouse leaves.
     Global since the actions are rendered by the parent */
  .row:is(:hover, :focus-visible, :has(:global(:focus-visible))) {
    & .age {
      opacity: 0;
    }

    & .actions {
      opacity: 1;
    }
  }

  @media (hover: none) {
    /* Also beats the reveal above, as a tap leaves the row hovered */
    .row .age,
    .row:is(:hover, :focus-visible, :has(:global(:focus-visible))) .age {
      opacity: 1;
    }

    .row .actions {
      position: static;
      opacity: 1;
      margin-left: 0.25rem;
      margin-right: -0.5rem;
    }
  }
</style>
