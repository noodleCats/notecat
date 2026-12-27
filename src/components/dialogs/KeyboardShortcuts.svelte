<script lang="ts">
  import { shortcuts } from "@/app/shortcuts";
  import type { DialogProps } from "@/app/state/dialog.svelte";
  import Button from "@/components/ui/Button.svelte";
  import Dialog from "@/components/ui/Dialog.svelte";
  import Kbd from "@/components/ui/Kbd.svelte";
  import type { Shortcut, ShortcutKeys } from "@/types/shortcut";

  type ShortcutInfo = ShortcutKeys & Pick<Shortcut, "description">;

  // These only work on a focused row, so NoteList and TrashList handle them
  // instead of the global shortcuts
  const NOTE_LIST_SHORTCUTS: ShortcutInfo[] = [
    { key: "P", description: "Pin or unpin note" },
    { key: "↑/↓", alt: true, description: "Move pinned note" },
    { key: "Delete", description: "Move note to trash" },
  ];
  const TRASH_SHORTCUTS: ShortcutInfo[] = [
    { key: "Enter", description: "Restore note" },
    { key: "Delete", description: "Delete note forever" },
  ];

  let { close }: DialogProps = $props();

  const id = $props.id();
  const titleId = `${id}-title`;

  let closeButton = $state<Button>();
</script>

{#snippet list(items: ShortcutInfo[])}
  <dl
    class="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2.5 rounded-lg border border-default bg-surface px-4 py-3 text-sm"
  >
    {#each items as { description, key, ctrl, alt, shift }}
      <dt class="text-primary">{description}</dt>
      <dd class="flex justify-end">
        <Kbd {key} {ctrl} {alt} {shift} standalone />
      </dd>
    {/each}
  </dl>
{/snippet}

{#snippet section(title: string, items: ShortcutInfo[])}
  <section>
    <h3 class="mb-2 text-sm font-medium text-secondary">{title}</h3>
    {@render list(items)}
  </section>
{/snippet}

<Dialog
  aria-labelledby={titleId}
  ondismiss={() => close()}
  onopen={() => closeButton?.focus()}
  class="flex max-h-[calc(100%-2rem)] w-full max-w-sm flex-col bg-base p-6 md:max-w-3xl"
>
  <h2 id={titleId} class="text-xl font-semibold text-primary">
    Keyboard shortcuts
  </h2>

  <div class="mt-4 grid min-h-0 gap-x-6 gap-y-4 overflow-y-auto md:grid-cols-2">
    <section>
      <!-- Only needed to line up with the headings in the second column -->
      <h3 class="mb-2 text-sm font-medium text-secondary max-md:hidden">
        General
      </h3>
      {@render list(Object.values<Shortcut>(shortcuts))}
    </section>
    <div class="flex flex-col gap-4">
      {@render section("In the note list", NOTE_LIST_SHORTCUTS)}
      {@render section("In the trash", TRASH_SHORTCUTS)}
    </div>
  </div>

  <div class="mt-6 flex justify-end">
    <Button bind:this={closeButton} onclick={() => close()}>Close</Button>
  </div>
</Dialog>
