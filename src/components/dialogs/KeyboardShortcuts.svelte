<script lang="ts">
  import { getAllShortcuts } from "@/app/shortcuts";
  import type { DialogProps } from "@/app/state/dialog.svelte";
  import Button from "@/components/ui/Button.svelte";
  import Dialog from "@/components/ui/Dialog.svelte";
  import Kbd from "@/components/ui/Kbd.svelte";

  let { close }: DialogProps = $props();

  const id = $props.id();
  const titleId = `${id}-title`;

  let closeButton = $state<Button>();
</script>

<Dialog
  aria-labelledby={titleId}
  ondismiss={() => close()}
  onopen={() => closeButton?.focus()}
  class="w-full max-w-sm rounded-2xl border border-border bg-bg p-6 shadow-md"
>
  <h2 id={titleId} class="text-xl font-semibold text-text">
    Keyboard shortcuts
  </h2>

  <dl
    class="mt-4 grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2.5 rounded-lg border border-border bg-bg-sidebar px-4 py-3 text-sm"
  >
    {#each getAllShortcuts() as { description, key, ctrl, alt, shift }}
      <dt class="text-text">{description}</dt>
      <dd class="flex justify-end">
        <Kbd {key} {ctrl} {alt} {shift} standalone />
      </dd>
    {/each}
  </dl>

  <div class="mt-6 flex justify-end">
    <Button bind:this={closeButton} onclick={() => close()}>Close</Button>
  </div>
</Dialog>
