<script lang="ts">
  import Button from "@/components/ui/Button.svelte";
  import Icon from "@/components/ui/Icon.svelte";
  import Kbd from "@/components/ui/Kbd.svelte";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { createNoteAndFocus } from "@/app/commands";
  import { shortcuts } from "@/app/shortcuts";
  import { toAriaKeyshortcuts } from "@/lib/keyboard";
  import RecentNotes from "./RecentNotes.svelte";
  import pawPrints from "@/assets/paw-prints.svg?raw";

  const hasNotes = $derived(notekeeper.notes.length > 0);
  let hovered = $state(false);
</script>

{#snippet newNoteButton(hasNotes: boolean)}
  <Button
    variant="ghost"
    class="text-text"
    aria-keyshortcuts={toAriaKeyshortcuts(shortcuts.new)}
    onclick={createNoteAndFocus}
    onpointerenter={() => (hovered = true)}
    onpointerleave={() => (hovered = false)}
  >
    <span>{hasNotes ? "or start a new one" : "Create your first note"}</span>
    <Kbd {...shortcuts.new} highlighted={hovered} />
  </Button>
{/snippet}

<div
  id="empty"
  class="@container-size flex min-w-0 flex-1 flex-col items-center justify-center-safe gap-6 overflow-y-auto px-5 py-8 text-center"
>
  <div
    class={[
      "text-text-tertiary opacity-20",
      hasNotes
        ? "[@container(height<35rem)]:hidden"
        : "[@container(height<15rem)]:hidden",
    ]}
  >
    <Icon icon={pawPrints} --size="10rem" />
  </div>
  <div
    class="flex w-full max-w-96 flex-col items-center gap-3 text-text-secondary"
  >
    {#if hasNotes}
      <h2>Pick up where you left off,</h2>
      <RecentNotes />
      {@render newNoteButton(hasNotes)}
    {:else}
      <p>No notes yet.</p>
      {@render newNoteButton(hasNotes)}
    {/if}
  </div>
</div>
