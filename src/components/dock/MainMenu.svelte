<script lang="ts">
  import Archive from "@lucide/svelte/icons/archive";
  import ArchiveRestore from "@lucide/svelte/icons/archive-restore";
  import Binary from "@lucide/svelte/icons/binary";
  import Download from "@lucide/svelte/icons/download";
  import FolderUp from "@lucide/svelte/icons/folder-up";
  import Info from "@lucide/svelte/icons/info";
  import Keyboard from "@lucide/svelte/icons/keyboard";
  import Plus from "@lucide/svelte/icons/plus";
  import SpellCheck from "@lucide/svelte/icons/spell-check";
  import Trash from "@lucide/svelte/icons/trash";
  import Type from "@lucide/svelte/icons/type";
  import Upload from "@lucide/svelte/icons/upload";
  import X from "@lucide/svelte/icons/x";
  import { notekeeper } from "@/app/notekeeper.svelte";
  import { closeActiveNote, createNoteAndFocus } from "@/app/commands/notes";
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
  import Menubar from "@/components/ui/menu/Menubar.svelte";
  import Menu from "@/components/ui/menu/Menu.svelte";
  import MenuItem from "@/components/ui/menu/MenuItem.svelte";
  import MenuGroup from "@/components/ui/menu/MenuGroup.svelte";
  import Icon from "@/components/ui/Icon.svelte";
  import ThemeSwitch from "./ThemeSwitch.svelte";
  import notecatLogo from "@/assets/logo.svg?raw";

  // Phones only fit two columns, so some groups go below the others, with their
  // items in pairs. The gap makes up for the padding and border between the
  // groups above, so the columns line up
  const phoneRows =
    "max-sm:col-span-2 max-sm:grid max-sm:grid-flow-row-dense max-sm:grid-cols-2 max-sm:gap-x-4.5 max-sm:border-t max-[23rem]:gap-x-2.5";

  const noActiveNote = $derived(notekeeper.activeNote === null);
</script>

<Menubar bind:open={menuState.open}>
  <Menu label="Menu">
    {#snippet trigger()}
      <Icon icon={notecatLogo} --size="28px" />
    {/snippet}

    <MenuGroup label="Note" class="sm:row-span-2">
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
      <MenuItem icon={Trash} disabled={noActiveNote} onclick={trashActiveNote}>
        Move to trash
      </MenuItem>
    </MenuGroup>

    <MenuGroup label="Import and export" class="border-l sm:pb-0">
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

    <!-- Continues the column above, except on phones, where it would leave a
         gap beside it -->
    <MenuGroup label="Backup" class={["sm:border-l sm:pt-0", phoneRows]}>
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
    </MenuGroup>

    <MenuGroup
      label="View and help"
      class={[
        "sm:col-start-3 sm:row-span-2 sm:row-start-1 sm:border-l",
        phoneRows,
      ]}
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
      <div class="max-[27rem]:col-span-2"><ThemeSwitch /></div>
      {#if !touchPhone.current}
        <MenuItem icon={Keyboard} onclick={openKeyboardShortcuts}>
          Shortcuts…
        </MenuItem>
      {/if}
      <MenuItem icon={Info} onclick={openAbout}>About…</MenuItem>
    </MenuGroup>
  </Menu>
</Menubar>
