<script lang="ts">
  import Archive from "@lucide/svelte/icons/archive";
  import ArchiveRestore from "@lucide/svelte/icons/archive-restore";
  import Binary from "@lucide/svelte/icons/binary";
  import Download from "@lucide/svelte/icons/download";
  import FolderUp from "@lucide/svelte/icons/folder-up";
  import Info from "@lucide/svelte/icons/info";
  import Keyboard from "@lucide/svelte/icons/keyboard";
  import Pin from "@lucide/svelte/icons/pin";
  import PinOff from "@lucide/svelte/icons/pin-off";
  import Plus from "@lucide/svelte/icons/plus";
  import SpellCheck from "@lucide/svelte/icons/spell-check";
  import Trash from "@lucide/svelte/icons/trash";
  import Type from "@lucide/svelte/icons/type";
  import Upload from "@lucide/svelte/icons/upload";
  import X from "@lucide/svelte/icons/x";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import {
    closeActiveNote,
    createNoteAndFocus,
    toggleActiveNotePin,
  } from "@/app/commands/notes";
  import {
    exportActiveNoteAsText,
    exportAllNotesAsZip,
  } from "@/app/commands/export";
  import { backUpAllNotes, restoreFromBackup } from "@/app/commands/backup";
  import { importNotes } from "@/app/commands/import";
  import {
    toggleByteSize,
    toggleMonospace,
    toggleSpellcheck,
    openKeyboardShortcuts,
    openAbout,
  } from "@/app/commands/view";
  import { trashActiveNote } from "@/app/commands/trash";
  import { shortcuts } from "@/app/shortcuts";
  import { editorState } from "@/app/state/editor.svelte";
  import { touchPhone } from "@/app/state/layout.svelte";
  import { menuState } from "@/app/state/menu.svelte";
  import { isPinned } from "@/shared/note";
  import Menubar from "@/components/ui/menu/Menubar.svelte";
  import Menu from "@/components/ui/menu/Menu.svelte";
  import MenuItem from "@/components/ui/menu/MenuItem.svelte";
  import MenuGroup from "@/components/ui/menu/MenuGroup.svelte";
  import Icon from "@/components/ui/Icon.svelte";
  import ThemeSwitch from "./ThemeSwitch.svelte";
  import notecatLogo from "@/assets/logo.svg?raw";

  const noActiveNote = $derived(notekeeper.activeNote === null);
  const pinned = $derived(
    notekeeper.activeNote !== null && isPinned(notekeeper.activeNote),
  );
</script>

<Menubar bind:open={menuState.open}>
  <Menu label="Menu">
    {#snippet trigger()}
      <Icon icon={notecatLogo} --size="28px" />
    {/snippet}

    <MenuGroup label="Note">
      <MenuItem
        icon={Plus}
        shortcut={shortcuts.new}
        onclick={createNoteAndFocus}
      >
        New note
      </MenuItem>
      <MenuItem
        icon={X}
        shortcut={shortcuts.close}
        disabled={noActiveNote}
        onclick={closeActiveNote}
      >
        Close note
      </MenuItem>
      <MenuItem
        icon={pinned ? PinOff : Pin}
        disabled={noActiveNote}
        onclick={toggleActiveNotePin}
      >
        {pinned ? "Unpin note" : "Pin note"}
      </MenuItem>
      <MenuItem icon={Trash} disabled={noActiveNote} onclick={trashActiveNote}>
        Move to trash
      </MenuItem>
    </MenuGroup>

    <MenuGroup label="Import and export" class="border-l">
      <MenuItem icon={Download} onclick={importNotes}>Import…</MenuItem>
      <MenuItem
        icon={Upload}
        disabled={noActiveNote}
        onclick={exportActiveNoteAsText}
      >
        Export note
      </MenuItem>
      <MenuItem
        icon={FolderUp}
        disabled={notekeeper.notes.length === 0}
        onclick={exportAllNotesAsZip}
      >
        Export all
      </MenuItem>
    </MenuGroup>

    <!-- Phones only fit two columns, so this goes below them -->
    <MenuGroup
      label="View"
      class="max-sm:col-span-2 max-sm:border-t sm:border-l"
    >
      <MenuItem
        icon={Type}
        shortcut={shortcuts.monospace}
        checked={editorState.font === "monospace"}
        onclick={toggleMonospace}
      >
        Monospace
      </MenuItem>
      <MenuItem
        icon={SpellCheck}
        shortcut={shortcuts.spellcheck}
        checked={editorState.spellcheck}
        onclick={toggleSpellcheck}
      >
        Spellcheck
      </MenuItem>
      <MenuItem
        icon={Binary}
        checked={editorState.byteSizeShown}
        onclick={toggleByteSize}
      >
        Byte size
      </MenuItem>
      <ThemeSwitch />
    </MenuGroup>

    <!-- On phones, the gap makes up for the padding and border between the groups
         above, so the items line up with theirs -->
    <MenuGroup
      label="Backup and help"
      class="col-span-full border-t py-1 text-sm text-secondary max-sm:grid max-sm:grid-cols-2 max-sm:gap-x-4.5 max-[23rem]:gap-x-2.5 sm:flex sm:justify-between sm:*:w-auto"
    >
      <MenuItem
        icon={Archive}
        disabled={notekeeper.allNotes.length === 0}
        onclick={backUpAllNotes}
      >
        Back up all
      </MenuItem>
      <MenuItem icon={ArchiveRestore} onclick={restoreFromBackup}>
        Restore…
      </MenuItem>
      {#if !touchPhone.current}
        <MenuItem icon={Keyboard} onclick={openKeyboardShortcuts}>
          Shortcuts…
        </MenuItem>
      {/if}
      <MenuItem icon={Info} onclick={openAbout}>About…</MenuItem>
    </MenuGroup>
  </Menu>
</Menubar>
