<script lang="ts">
  import PanelLeft from "@lucide/svelte/icons/panel-left";
  import { toggleSidebar } from "@/app/commands";
  import { isSidebarShown } from "@/app/state/sidebar.svelte";
  import Icon from "@/components/ui/Icon.svelte";
  import MainMenu from "@/components/header/MainMenu.svelte";
  import NoteStatus from "@/components/header/NoteStatus.svelte";
  import notecatLogo from "@/assets/logo.svg?raw";

  const sidebarVisible = $derived(isSidebarShown());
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
  </div>
  <div class="ml-auto flex min-w-0 items-center gap-3">
    <NoteStatus />
  </div>
</header>
