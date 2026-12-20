<script lang="ts">
  import CircleArrowUp from "@lucide/svelte/icons/circle-arrow-up";
  import PanelLeft from "@lucide/svelte/icons/panel-left";
  import { toggleSidebar } from "@/app/commands";
  import { shortcuts } from "@/app/shortcuts";
  import { isSidebarShown } from "@/app/state/sidebar.svelte";
  import { formatShortcut, toAriaKeyshortcuts } from "@/lib/keyboard";
  import Button from "@/components/ui/Button.svelte";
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
  class="flex items-center gap-3 border-b border-border py-2 pr-4 pl-3 max-sm:px-2"
>
  <div class="flex shrink-0 items-center gap-3 max-sm:gap-1">
    <button
      type="button"
      class="cursor-pointer rounded-sm p-1.5 text-icon transition-colors hover:bg-bg-hover hover:text-icon-hover"
      title="{sidebarVisible
        ? 'Hide sidebar'
        : 'Show sidebar'} ({formatShortcut(shortcuts.sidebar)})"
      aria-label="Sidebar"
      aria-expanded={sidebarVisible}
      aria-controls="sidebar"
      aria-keyshortcuts={toAriaKeyshortcuts(shortcuts.sidebar)}
      onclick={toggleSidebar}
    >
      <PanelLeft size={20} />
    </button>
    <span class="flex max-sm:hidden">
      <Icon icon={notecatLogo} label="Notecat" --size="32px" />
    </span>
    <MainMenu />
    {#if updateState.apply}
      <div transition:fade={{ duration: 150 }}>
        <Button
          size="sm"
          title="Reload to get the latest version"
          onclick={saveAndUpdate}
        >
          <CircleArrowUp size={16} />
          <span>Update<span class="max-sm:sr-only">{" available"}</span></span>
        </Button>
      </div>
    {/if}
  </div>
  <div class="ml-auto flex min-w-0 items-center gap-3">
    <NoteStatus />
  </div>
</header>
