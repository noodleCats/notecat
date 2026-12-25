<script lang="ts">
  import CircleArrowUp from "@lucide/svelte/icons/circle-arrow-up";
  import { saveAndUpdate } from "@/app/commands/edits";
</script>

<button
  type="button"
  class="flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 text-primary transition-colors hover:bg-surface-hover"
  title="Reload to get the latest version"
  onclick={saveAndUpdate}
>
  <CircleArrowUp size={16} />
  <span class="max-sm:sr-only">Update</span>
</button>
