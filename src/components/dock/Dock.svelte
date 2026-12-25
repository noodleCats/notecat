<script lang="ts">
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { notesPanelState } from "@/app/state/panel.svelte";
  import { updateState } from "@/app/state/update.svelte";
  import MainMenu from "@/components/dock/MainMenu.svelte";
  import NewNoteButton from "@/components/dock/NewNoteButton.svelte";
  import NoteCounts from "@/components/dock/NoteCounts.svelte";
  import NoteInfo from "@/components/dock/NoteInfo.svelte";
  import NotesToggle from "@/components/dock/NotesToggle.svelte";
  import SaveStatus from "@/components/dock/SaveStatus.svelte";
  import UpdateButton from "@/components/dock/UpdateButton.svelte";
  import NotesPanel from "@/components/notes/NotesPanel.svelte";

  const activeNote = $derived(notekeeper.activeNote);

  let notesToggle = $state<HTMLButtonElement>();
</script>

<div
  id="dock"
  class="pointer-events-none absolute inset-x-0 bottom-8 z-10 grid grid-cols-[minmax(0,auto)] justify-center px-3"
>
  {#if notesPanelState.open}
    <NotesPanel toggle={notesToggle} />
  {/if}

  <div
    class="pointer-events-auto flex min-w-0 items-center gap-0.5 rounded-2xl border border-default bg-surface p-1 text-sm shadow-md"
  >
    <MainMenu />
    <NotesToggle bind:element={notesToggle} />
    {#if activeNote !== null}
      <NoteInfo note={activeNote} />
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
