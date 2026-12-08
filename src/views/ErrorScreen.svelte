<script lang="ts">
  import { fade, fly } from "svelte/transition";
  import Check from "@lucide/svelte/icons/check";
  import Copy from "@lucide/svelte/icons/copy";
  import errorIcon from "@/assets/error.svg?raw";
  import Button from "@/components/ui/Button.svelte";
  import Icon from "@/components/ui/Icon.svelte";
  import { REPO_URL } from "@/shared/constants";

  interface Props {
    title: string;
    content: string;
    error: Error;
  }

  let { title, content, error }: Props = $props();

  const id = $props.id();
  const titleId = `${id}-title`;
  const contentId = `${id}-content`;

  /** Everything needed to diagnose the error, for copying or reporting */
  function describe(err: Error): string {
    const version = __APP_COMMIT__
      ? `${__APP_VERSION__} (${__APP_COMMIT__.slice(0, 7)})`
      : __APP_VERSION__;
    const heading = `${err.name}: ${err.message}`;
    // V8 starts the stack with the heading, other engines don't
    const trace = err.stack?.startsWith(heading)
      ? err.stack
      : [heading, err.stack].filter(Boolean).join("\n");

    return [`Notecat ${version}`, navigator.userAgent, "", trace].join("\n");
  }

  const details = $derived(describe(error));

  const issueUrl = `${REPO_URL}/issues`;

  let copyState = $state<"idle" | "copied" | "failed">("idle");
  let copyTimer: ReturnType<typeof setTimeout> | undefined;

  async function copyDetails() {
    try {
      await navigator.clipboard.writeText(details);
      copyState = "copied";
    } catch {
      copyState = "failed";
    }
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => (copyState = "idle"), 2000);
  }
</script>

<main
  class="flex min-h-0 grow overflow-y-auto"
  transition:fade={{ duration: 150 }}
>
  <div
    class="m-auto flex w-full max-w-md flex-col items-center px-6 py-10 text-center"
    role="alert"
    aria-labelledby={titleId}
    aria-describedby={contentId}
    in:fly={{ y: 8, duration: 250, delay: 50 }}
  >
    <div class="text-text">
      <Icon icon={errorIcon} --size="5.5rem" />
    </div>

    <h1 id={titleId} class="mt-6 text-2xl font-semibold text-text">
      {title}
    </h1>
    <p id={contentId} class="mt-2 text-balance text-text-secondary">
      {content}
    </p>

    <div
      class="mt-8 w-full overflow-hidden rounded-lg border border-border bg-bg-sidebar text-left"
    >
      <div
        class="flex items-center justify-between border-b border-border py-1 pr-1 pl-3"
      >
        <h2 class="text-sm font-medium text-text-danger">Error</h2>
        <button
          type="button"
          class="flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-sm text-text-tertiary transition-colors hover:bg-bg-sidebar-hover hover:text-text"
          onclick={copyDetails}
        >
          {#if copyState === "copied"}
            <Check size={14} aria-hidden="true" />
            Copied
          {:else}
            <Copy size={14} aria-hidden="true" />
            {copyState === "failed" ? "Couldn't copy" : "Copy details"}
          {/if}
        </button>
      </div>
      <p
        class="max-h-40 overflow-y-auto px-3 py-2.5 font-mono text-sm wrap-break-word text-text"
      >
        {error.message}
      </p>
    </div>

    <div class="mt-6 flex w-full flex-wrap items-center justify-between gap-3">
      <a
        href={issueUrl}
        target="_blank"
        rel="noopener noreferrer"
        class="rounded-sm text-sm text-text-tertiary underline decoration-text-tertiary underline-offset-2 transition-colors hover:text-text hover:decoration-text"
        >View issues on GitHub</a
      >
      <Button onclick={() => window.location.reload()}>Reload</Button>
    </div>
  </div>
</main>
