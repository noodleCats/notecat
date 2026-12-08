<script lang="ts">
  import type { DialogProps } from "@/app/state/dialog.svelte";
  import { REPO_URL } from "@/shared/constants";
  import { formatDate } from "@/lib/formatting";
  import type { Timestamp } from "@/shared/timestamp";
  import notecatLogo from "@/assets/logo.svg?raw";
  import Button from "@/components/ui/Button.svelte";
  import Dialog from "@/components/ui/Dialog.svelte";
  import Icon from "@/components/ui/Icon.svelte";

  const buildTimestamp = Date.parse(__BUILD_DATE__) as Timestamp;
  const buildDate = formatDate(buildTimestamp);
  const commitShort = __APP_COMMIT__?.slice(0, 7);

  let { close }: DialogProps = $props();

  const id = $props.id();
  const titleId = `${id}-title`;

  let doneButton = $state<Button>();

  const linkStyle =
    "rounded-sm underline decoration-text-tertiary underline-offset-2 transition-colors hover:text-text hover:decoration-text";
</script>

<Dialog
  aria-labelledby={titleId}
  ondismiss={() => close()}
  onopen={() => doneButton?.focus()}
  class="w-full max-w-sm rounded-2xl border border-border bg-bg p-6 shadow-md"
>
  <div class="flex flex-col items-center text-center">
    <Icon icon={notecatLogo} --size="4rem" />
    <h2 id={titleId} class="mt-3 text-xl font-semibold text-text">Notecat</h2>
    <p class="mt-1 text-text-secondary">a cat that notes</p>
  </div>

  <dl
    class="mt-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-lg border border-border bg-bg-sidebar px-4 py-3 text-sm"
  >
    <dt class="text-text-tertiary">Version</dt>
    <dd class="text-right text-text">{__APP_VERSION__}</dd>

    {#if __APP_COMMIT__}
      <dt class="text-text-tertiary">Commit</dt>
      <dd class="text-right font-mono text-text">
        <a
          href="{REPO_URL}/commit/{__APP_COMMIT__}"
          target="_blank"
          rel="noopener noreferrer"
          title={__APP_COMMIT__}
          class={linkStyle}>{commitShort}</a
        >
      </dd>
    {/if}

    <dt class="text-text-tertiary">Built</dt>
    <dd class="text-right text-text">
      <time datetime={__BUILD_DATE__}>{buildDate}</time>
    </dd>
  </dl>

  <div class="mt-6 flex flex-wrap items-center justify-between gap-3">
    <p class="text-sm text-text-tertiary">
      <a
        href={REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        class={linkStyle}>Source code</a
      >
      ·
      <a
        href="{REPO_URL}/blob/main/LICENSE"
        target="_blank"
        rel="noopener noreferrer"
        class={linkStyle}>License</a
      >
    </p>
    <Button bind:this={doneButton} onclick={() => close()}>Close</Button>
  </div>
</Dialog>
