<script lang="ts">
  import Button from "@/components/ui/Button.svelte";
  import Icon from "@/components/ui/Icon.svelte";
  import Kbd from "@/components/ui/Kbd.svelte";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { createNoteAndFocus } from "@/app/commands";
  import { shortcuts } from "@/app/shortcuts";
  import { toAriaKeyshortcuts } from "@/lib/keyboard";
  import pawPrints from "@/assets/paw-prints.svg?raw";

  const hasNotes = $derived(notekeeper.allNotes.length > 0);
  let hovered = $state(false);
</script>

<div
  id="empty"
  class="@container-size flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center"
>
  <div class="text-text-tertiary opacity-20 [@container(height<15rem)]:hidden">
    <Icon icon={pawPrints} --size="10rem" />
  </div>
  <div class="flex flex-col items-center gap-3 text-text-secondary">
    <p>{hasNotes ? "Pick a note from the sidebar, or" : "No notes yet."}</p>
    <Button
      variant="ghost"
      class="text-text"
      aria-keyshortcuts={toAriaKeyshortcuts(shortcuts.new)}
      onclick={createNoteAndFocus}
      onpointerenter={() => (hovered = true)}
      onpointerleave={() => (hovered = false)}
    >
      <span>{hasNotes ? "start a new one" : "Create your first note"}</span>
      <Kbd {...shortcuts.new} highlighted={hovered} />
    </Button>
  </div>
</div>
