<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { registerAppShortcuts } from "@/app/shortcuts";
  import { setTickInterval } from "@/app/state/time.svelte";
  import { modalState } from "@/app/state/modal.svelte";
  import Header from "@/components/header/Header.svelte";
  import Sidebar from "@/components/sidebar/Sidebar.svelte";
  import Editor from "@/components/editor/Editor.svelte";
  import Print from "@/components/editor/Print.svelte";
  import Empty from "@/components/editor/Empty.svelte";
  import Modal from "@/components/dialogs/Modal.svelte";
  import QuickSwitcher from "@/components/dialogs/QuickSwitcher.svelte";
  import { switcherState } from "@/app/state/switcher.svelte";
  import { applyTheme, resolveTheme } from "@/app/state/theme.svelte";
  import { setSidebarOverlayOpen } from "@/app/state/sidebar.svelte";

  const activeNote = $derived(notekeeper.activeNote);
  const activeNoteId = $derived(activeNote?.id ?? null);

  // In the narrow layout opening a note hides the sidebar, and
  // closing one brings it back
  $effect(() => {
    const noNote = activeNoteId === null;
    untrack(() => setSidebarOverlayOpen(noNote));
  });

  $effect(() => {
    applyTheme(resolveTheme());
  });

  onMount(() => {
    const cleanups: (() => void)[] = [
      registerAppShortcuts(),
      setTickInterval(),
    ];

    return () => cleanups.forEach((cleanup) => cleanup());
  });
</script>

<svelte:head>
  <title>{activeNote ? `${activeNote.title} | Notecat` : `Notecat`}</title>
</svelte:head>

<Header />
<main class="relative isolate flex min-h-0 flex-1">
  <Sidebar />
  {#if activeNote !== null}
    <Editor note={activeNote} />
  {:else}
    <Empty />
  {/if}

  {#if switcherState.open}
    <QuickSwitcher />
  {/if}

  {#if modalState.modal !== null}
    <Modal {...modalState.modal} />
  {/if}
</main>

{#if activeNote !== null}
  <Print note={activeNote} />
{/if}
