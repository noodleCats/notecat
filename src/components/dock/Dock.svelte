<script lang="ts">
  import { notekeeper } from "@/app/notekeeper.svelte";
  import {
    isDockHidden,
    setDockFocused,
    setPointerNearDock,
  } from "@/app/state/dock.svelte";
  import { notesPanelState } from "@/app/state/panel.svelte";
  import { updateState } from "@/app/state/update.svelte";
  import MainMenu from "@/components/dock/MainMenu.svelte";
  import NewNoteButton from "@/components/dock/NewNoteButton.svelte";
  import NoteCounts from "@/components/dock/NoteCounts.svelte";
  import NoteInfo from "@/components/dock/NoteInfo.svelte";
  import NotesToggle from "@/components/dock/NotesToggle.svelte";
  import PreviewToggle from "@/components/dock/PreviewToggle.svelte";
  import SaveStatus from "@/components/dock/SaveStatus.svelte";
  import UpdateButton from "@/components/dock/UpdateButton.svelte";
  import NotesPanel from "@/components/notes/NotesPanel.svelte";

  /** How close to the bottom of the window the mouse brings the dock back */
  const REVEAL_HEIGHT = 96;

  const activeNote = $derived(notekeeper.activeNote);
  const hidden = $derived(isDockHidden());

  let dock: HTMLElement;
  let notesToggle = $state<HTMLButtonElement>();

  function onpointermove(event: PointerEvent) {
    // Scrolling can also trigger this event, even if the mouse didn't move
    const moved = event.movementX !== 0 || event.movementY !== 0;
    if (event.pointerType === "touch" || !moved) return;

    setPointerNearDock(
      event.clientY > window.innerHeight - REVEAL_HEIGHT ||
        dock.contains(event.target as Node),
    );
  }

  // Only keyboard focus counts. Otherwise, clicking a button in the dock would
  // keep it visible
  function onfocusin(event: FocusEvent) {
    const target = event.target as Element;
    setDockFocused(dock.contains(target) && target.matches(":focus-visible"));
  }
</script>

<!-- Some browsers don't fire focusout when the focused element is removed, so
this checks where the focus goes instead -->
<svelte:window {onpointermove} {onfocusin} />

<!-- Stays focusable while hidden, so Tab can bring it back -->
<div
  bind:this={dock}
  id="dock"
  class={[
    "pointer-events-none absolute inset-x-0 bottom-8 z-10 grid grid-cols-[minmax(0,auto)] justify-center px-3 transition-[opacity,translate]",
    hidden && "translate-y-6 opacity-0",
  ]}
>
  {#if notesPanelState.open}
    <NotesPanel toggle={notesToggle} />
  {/if}

  <div
    class={[
      "flex min-w-0 items-center gap-1 rounded-2xl border border-default bg-surface p-1 text-sm shadow-md",
      !hidden && "pointer-events-auto",
    ]}
  >
    <MainMenu />
    <div
      class={[
        "flex min-w-0 items-center",
        activeNote !== null && "-mr-px -ml-0.5",
      ]}
    >
      {#if activeNote !== null}
        <PreviewToggle />
      {/if}
      <NotesToggle bind:element={notesToggle} />
      {#if activeNote !== null}
        <NoteInfo note={activeNote} />
      {/if}
    </div>
    {#if activeNote !== null}
      <SaveStatus />
    {/if}
    {#if updateState.apply}
      <UpdateButton />
    {/if}
    <NewNoteButton />
  </div>

  <!-- Sits below the dock, so that the counts don't resize it -->
  {#if activeNote !== null}
    <NoteCounts note={activeNote} />
  {/if}
</div>
