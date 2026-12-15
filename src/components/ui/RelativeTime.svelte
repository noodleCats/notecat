<script lang="ts">
  import type { ClassValue } from "svelte/elements";
  import { time } from "@/app/state/time.svelte";
  import {
    formatDate,
    formatRelativeDate,
    formatShortRelativeDate,
  } from "@/lib/formatting";
  import type { Timestamp } from "@/shared/timestamp";

  interface Props {
    timestamp: Timestamp;
    /** Says what happened then, e.g. "Edited" */
    label: string;
    /** Abbreviates the time and moves the label to the tooltip */
    short?: boolean;
    class?: ClassValue;
  }

  let { timestamp, label, short = false, class: className }: Props = $props();

  const fullDate = $derived(formatDate(timestamp));
</script>

<time
  datetime={new Date(timestamp).toISOString()}
  title={short ? `${label} ${fullDate}` : fullDate}
  class={className}
>
  {short
    ? formatShortRelativeDate(timestamp, time.now)
    : `${label} ${formatRelativeDate(timestamp, time.now)}`}
</time>
