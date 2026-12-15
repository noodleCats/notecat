<script lang="ts">
  import CircleArrowUp from "@lucide/svelte/icons/circle-arrow-up";
  import PanelLeft from "@lucide/svelte/icons/panel-left";
  import { toggleSidebar } from "@/app/commands";
  import { isSidebarShown } from "@/app/state/sidebar.svelte";
  import Icon from "@/components/ui/Icon.svelte";
  import MainMenu from "@/components/header/MainMenu.svelte";
  import NoteStatus from "@/components/header/NoteStatus.svelte";
  import notecatLogo from "@/assets/logo.svg?raw";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { updateState } from "@/app/state/update.svelte";
  import { fade } from "svelte/transition";

  const sidebarVisible = $derived(isSidebarShown());

  function saveAndUpdate() {
    // Saved first, so reloading doesn't warn about unsaved edits
    notekeeper.saveActiveNote().andTee(() => updateState.apply?.());
  }
</script>

<header
  id="header"
  class="flex items-center gap-3 border-b border-border px-4 py-2 max-sm:px-2"
>
  <div class="flex shrink-0 items-center gap-3 max-sm:gap-1">
    <button
      type="button"
      class="cursor-pointer rounded-sm p-1.5 text-icon transition-colors hover:bg-bg-hover hover:text-icon-hover"
      title="{sidebarVisible ? 'Hide sidebar' : 'Show sidebar'} (Ctrl+B)"
      aria-label="Sidebar"
      aria-expanded={sidebarVisible}
      aria-controls="sidebar"
      aria-keyshortcuts="Control+B"
      onclick={toggleSidebar}
    >
      <PanelLeft size={20} />
    </button>
    <span class="flex max-sm:hidden">
      <Icon icon={notecatLogo} label="Notecat" --size="32px" />
    </span>
    <MainMenu />
    {#if updateState.apply}
      <button
        transition:fade={{ duration: 150 }}
        type="button"
        class="flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-bg-button px-2 py-1 text-sm whitespace-nowrap text-text transition hover:bg-bg-button-hover motion-safe:active:scale-96"
        title="Reload to get the latest version"
        onclick={saveAndUpdate}
      >
        <CircleArrowUp size={16} />
        <span>Update<span class="max-sm:sr-only">{" available"}</span></span>
      </button>
    {/if}
  </div>
  <div class="ml-auto flex min-w-0 items-center gap-3">
    <NoteStatus />
  </div>
</header>
