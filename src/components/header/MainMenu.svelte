<script lang="ts">
  import { notekeeper } from "@/app/notekeeper.svelte";
  import {
    closeActiveNote,
    createNoteAndFocus,
    exportActiveNoteAsText,
    backUpAllNotes,
    exportAllNotesAsZip,
    importNotes,
    restoreFromBackup,
    openQuickSwitcher,
    trashActiveNote,
    openRepo,
    toggleMonospace,
  } from "@/app/commands";
  import { editorState } from "@/app/state/editor.svelte";
  import { menuState } from "@/app/state/menu.svelte";
  import Menubar from "@/components/ui/menu/Menubar.svelte";
  import Menu from "@/components/ui/menu/Menu.svelte";
  import MenuItem from "@/components/ui/menu/MenuItem.svelte";
  import MenuSeparator from "@/components/ui/menu/MenuSeparator.svelte";
  import ThemeSwitch from "./ThemeSwitch.svelte";
  import HelpFooter from "../ui/menu/HelpFooter.svelte";

  const noActiveNote = $derived(notekeeper.activeNote === null);
</script>

<Menubar bind:open={menuState.open}>
  <Menu label="file">
    <MenuItem shortcut={{ key: "N", alt: true }} onclick={createNoteAndFocus}>
      New note
    </MenuItem>
    <MenuItem
      shortcut={{ key: "W", alt: true }}
      disabled={noActiveNote}
      onclick={closeActiveNote}
    >
      Close note
    </MenuItem>

    <MenuSeparator />

    <MenuItem onclick={importNotes}>Import notes…</MenuItem>
    <MenuItem disabled={noActiveNote} onclick={exportActiveNoteAsText}>
      Export note as TXT
    </MenuItem>
    <MenuItem
      disabled={notekeeper.notes.length === 0}
      onclick={exportAllNotesAsZip}
    >
      Export all as ZIP
    </MenuItem>

    <MenuSeparator />

    <MenuItem
      disabled={notekeeper.allNotes.length === 0}
      onclick={backUpAllNotes}
    >
      Back up all notes
    </MenuItem>
    <MenuItem onclick={restoreFromBackup}>Restore from backup…</MenuItem>

    <MenuSeparator />

    <MenuItem disabled={noActiveNote} onclick={trashActiveNote}>
      Move to trash
    </MenuItem>
  </Menu>

  <Menu label="view">
    <MenuItem shortcut={{ key: "K", ctrl: true }} onclick={openQuickSwitcher}>
      Search notes…
    </MenuItem>

    <MenuItem shortcut={{ key: "M", ctrl: true }} onclick={toggleMonospace}>
      {editorState.font === "monospace"
        ? "Disable monospace font"
        : "Enable monospace font"}
    </MenuItem>

    <MenuSeparator />

    <ThemeSwitch />
  </Menu>

  <Menu label="help">
    <MenuItem external onclick={openRepo}>View source code</MenuItem>

    <MenuSeparator />

    <HelpFooter />
  </Menu>
</Menubar>
