<script lang="ts">
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { closeActiveNote, createNoteAndFocus } from "@/app/commands/notes";
  import {
    exportActiveNoteAsText,
    exportAllNotesAsZip,
  } from "@/app/commands/export";
  import { backUpAllNotes, restoreFromBackup } from "@/app/commands/backup";
  import { importNotes } from "@/app/commands/import";
  import {
    openQuickSwitcher,
    toggleByteSize,
    toggleMonospace,
    toggleSpellcheck,
    openKeyboardShortcuts,
    openAbout,
  } from "@/app/commands/view";
  import { trashActiveNote } from "@/app/commands/trash";
  import { shortcuts } from "@/app/shortcuts";
  import { editorState } from "@/app/state/editor.svelte";
  import { menuState } from "@/app/state/menu.svelte";
  import Menubar from "@/components/ui/menu/Menubar.svelte";
  import Menu from "@/components/ui/menu/Menu.svelte";
  import MenuItem from "@/components/ui/menu/MenuItem.svelte";
  import MenuSeparator from "@/components/ui/menu/MenuSeparator.svelte";
  import ThemeSwitch from "./ThemeSwitch.svelte";

  const noActiveNote = $derived(notekeeper.activeNote === null);
</script>

<Menubar bind:open={menuState.open}>
  <Menu label="file">
    <MenuItem shortcut={shortcuts.new} onclick={createNoteAndFocus}>
      New note
    </MenuItem>
    <MenuItem
      shortcut={shortcuts.close}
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
    <MenuItem shortcut={shortcuts.search} onclick={openQuickSwitcher}>
      Search notes…
    </MenuItem>

    <MenuSeparator />

    <MenuItem
      shortcut={shortcuts.monospace}
      checked={editorState.font === "monospace"}
      onclick={toggleMonospace}
    >
      Monospace font
    </MenuItem>
    <MenuItem
      shortcut={shortcuts.spellcheck}
      checked={editorState.spellcheck}
      onclick={toggleSpellcheck}
    >
      Spellcheck
    </MenuItem>
    <MenuItem checked={editorState.byteSizeShown} onclick={toggleByteSize}>
      Show byte size
    </MenuItem>

    <MenuSeparator />

    <ThemeSwitch />
  </Menu>

  <Menu label="help">
    <MenuItem onclick={openKeyboardShortcuts}>Keyboard shortcuts…</MenuItem>

    <MenuSeparator />

    <MenuItem onclick={openAbout}>About Notecat…</MenuItem>
  </Menu>
</Menubar>
