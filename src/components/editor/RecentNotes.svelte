<script lang="ts">
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { openNote } from "@/app/commands";
  import { formatPreview } from "@/lib/formatting";
  import RelativeTime from "@/components/ui/RelativeTime.svelte";

  const MAX_NOTES = 4;

  const recent = $derived(notekeeper.notes.slice(0, MAX_NOTES));
</script>

<ul
  id="recent-notes"
  class="w-full divide-y divide-border overflow-hidden rounded-xl border border-border text-left"
>
  {#each recent as note (note.id)}
    {const preview = $derived(formatPreview(note.content))}
    <li>
      <button
        type="button"
        class="block w-full cursor-pointer px-4 py-3 text-left -outline-offset-2 transition-colors hover:bg-bg-hover focus-visible:bg-bg-hover"
        onclick={() => openNote(note)}
      >
        <span class="flex items-center gap-2">
          <span
            class={[
              "min-w-0 flex-1 truncate",
              note.title ? "text-text" : "text-text-secondary",
            ]}
          >
            {note.title || "Untitled"}
          </span>

          <RelativeTime
            timestamp={note.updatedAt}
            label="Edited"
            short
            class="text-xs text-text-tertiary tabular-nums"
          />
        </span>

        {#if preview}
          <span class="mt-0.5 block truncate text-sm text-text-secondary">
            {preview}
          </span>
        {/if}
      </button>
    </li>
  {/each}
</ul>
