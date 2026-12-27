<script lang="ts">
  import { onMount } from "svelte";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { registerAppShortcuts } from "@/app/shortcuts";
  import { disableTransitionsOnResize } from "@/app/state/layout.svelte";
  import { setTickInterval } from "@/app/state/time.svelte";
  import { closeDialog, dialogState } from "@/app/state/dialog.svelte";
  import DropTarget from "@/components/DropTarget.svelte";
  import Dock from "@/components/dock/Dock.svelte";
  import Editor from "@/components/editor/Editor.svelte";
  import Print from "@/components/editor/Print.svelte";
  import Empty from "@/components/editor/Empty.svelte";
  import { applyTheme, resolveTheme } from "@/app/state/theme.svelte";

  const activeNote = $derived(notekeeper.activeNote);

  $effect(() => {
    applyTheme(resolveTheme());
  });

  onMount(() => {
    const cleanups: (() => void)[] = [
      registerAppShortcuts(),
      setTickInterval(),
      disableTransitionsOnResize(),
    ];

    return () => cleanups.forEach((cleanup) => cleanup());
  });
</script>

<svelte:head>
  <title
    >{activeNote
      ? `${activeNote.title.trim() || "Untitled"} | Notecat`
      : "Notecat"}</title
  >
</svelte:head>

<!-- A note prints on its own (see Print), without the rest of the app -->
<div class={["contents", activeNote !== null && "print:hidden"]}>
  <main class="relative isolate flex min-h-0 flex-1">
    {#if activeNote !== null}
      <Editor note={activeNote} />
    {:else}
      <Empty />
    {/if}
    <Dock />
    <DropTarget />

    {#if dialogState.current}
      {const ActiveDialog = $derived(dialogState.current.component)}
      <ActiveDialog {...dialogState.current.props} close={closeDialog} />
    {/if}
  </main>
</div>

{#if activeNote !== null}
  <Print note={activeNote} />
{/if}
