<script lang="ts">
  import type { Modal } from "@/types/modal";
  import type { DialogProps } from "@/app/state/dialog.svelte";
  import Button from "@/components/ui/Button.svelte";
  import Dialog from "@/components/ui/Dialog.svelte";

  /** Closes with the chosen button's ID */
  let { title, content, buttons, close }: Modal & DialogProps<string> =
    $props();

  const id = $props.id();
  const titleId = `${id}-title`;
  const contentId = `${id}-content`;

  let lastButtonRef = $state<Button>();
</script>

<!-- The last button is the default action, so it takes focus -->
<Dialog
  role="alertdialog"
  aria-labelledby={titleId}
  aria-describedby={contentId}
  ondismiss={() => close()}
  onopen={() => lastButtonRef?.focus()}
  class="max-w-100 bg-bg p-6"
>
  <h2 id={titleId} class="mb-2 text-xl font-semibold text-text">
    {title}
  </h2>
  <p id={contentId} class="mb-6 text-text-secondary">{content}</p>
  {#if buttons.length > 0}
    <div class="flex flex-wrap gap-3">
      {#each buttons.slice(0, -1) as button}
        <Button
          onclick={() => close(button.id)}
          variant={button.variant}
          class="flex-1">{button.label}</Button
        >
      {/each}

      {const lastButton = $derived(buttons.at(-1)!)}
      <Button
        bind:this={lastButtonRef}
        onclick={() => close(lastButton.id)}
        variant={lastButton.variant}
        class="flex-1">{lastButton.label}</Button
      >
    </div>
  {/if}
</Dialog>
