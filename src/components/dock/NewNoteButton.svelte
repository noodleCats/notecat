<script lang="ts">
  import Plus from "@lucide/svelte/icons/plus";
  import { createNoteAndFocus } from "@/app/commands/notes";
  import { shortcuts } from "@/app/shortcuts";
  import { formatShortcut, toAriaKeyshortcuts } from "@/lib/keyboard";
</script>

<button
  type="button"
  class="group flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full"
  title="New note ({formatShortcut(shortcuts.new)})"
  aria-label="New note"
  aria-keyshortcuts={toAriaKeyshortcuts(shortcuts.new)}
  onclick={createNoteAndFocus}
>
  <!-- Smaller than the button, which stays easy to tap -->
  <span
    class="flex size-7.5 items-center justify-center rounded-full bg-inverse text-inverse transition-colors group-hover:bg-(--text-color-secondary)"
  >
    <Plus size={18} />
  </span>
</button>
