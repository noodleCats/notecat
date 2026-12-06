import { type Result, ResultAsync, err, ok, okAsync } from "neverthrow";
import { type Note, isTrashed, newNote } from "@/shared/note";
import { getCurrentTime } from "@/shared/timestamp";
import { type UUIDv4, isValidUUID } from "@/shared/uuid";
import {
  deleteTrashedNotes,
  getAllNotes,
  replaceAllNotes,
  requestPersistentStorageOnce,
  restoreStoredNote,
  saveNote,
  saveNotes,
  trashStoredNote,
} from "@/data/storage";
import type { DBError } from "@/data/db";
import { variables } from "@/data/variables";
import { setupLifecycle } from "@/data/lifecycle";
import { createDebouncer } from "@/lib/debounce";
import { getByteSize } from "@/lib/stats";

const ACTIVE_NOTE_ID_STORAGE_KEY = "active-note-id";
const SAVE_DEBOUNCE_DELAY_MS = 1_000;
const MAX_SAVE_DEBOUNCE_DELAY_MS = 5_000;
const MAX_SAVE_RETRY_DELAY_MS = 60_000;

type EditableField = "title" | "content";

// Notes are stored as separate records, so each is measured on its own
// rather than stringifying the array (which would count `[]` and commas)
function getStoredByteSize(note: Note): number {
  return getByteSize(JSON.stringify(note));
}

class Notekeeper {
  private selectedNoteId = $state<UUIDv4 | null>(null);
  private editRevision = 0;
  private consecutiveSaveFailures = $state(0);
  private saveInProgress: ResultAsync<void, DBError> | undefined;
  private saveScheduler = createDebouncer(
    () => void this.saveActiveNote(),
    SAVE_DEBOUNCE_DELAY_MS,
    MAX_SAVE_DEBOUNCE_DELAY_MS,
  );
  private refreshInProgress: ResultAsync<void, DBError> | undefined;
  private refreshRequested = false;
  /** Stored size of each note, so a save only re-measures the note it wrote */
  private noteByteSizes = new Map<UUIDv4, number>();

  public notes = $state<Note[]>([]);
  public trash = $state<Note[]>([]);
  public activeNote = $derived(
    this.notes.find((note) => note.id === this.selectedNoteId) ?? null,
  );
  public unsavedEditsPresent = $state(false);
  public failingToSave = $derived(this.consecutiveSaveFailures > 0);
  public byteSize = $state(0);

  start(): ResultAsync<void, DBError> {
    const cleanup = setupLifecycle({
      onNotesChanged: () => void this.refreshNotes(),
      hasUnsavedEdits: () => this.unsavedEditsPresent,
      flushUnsavedEdits: () => void this.flushEdits(),
    });
    const dispose = () => {
      cleanup();
      this.saveScheduler.cancel();
    };
    import.meta.hot?.dispose(dispose);

    return this.refreshNotes()
      .map(() => this.restoreSelection())
      .orTee(dispose);
  }

  createNote(title?: string, content?: string): ResultAsync<UUIDv4, DBError> {
    return this.flushEdits().andThen(() => {
      const note = newNote(title, content);
      return saveNote(note)
        .andTee(() => {
          // A blank note isn't worth a permission prompt yet (its first
          // edit will ask instead), but one made from a file is
          if (title !== undefined || content !== undefined)
            requestPersistentStorageOnce();
        })
        .orTee((error) => console.error("Failed to create note:", error))
        .andThen(() => this.refreshNotes())
        .map(() => {
          this.selectLoadedNote(note.id);
          return note.id;
        });
    });
  }

  trashNote(noteId: UUIDv4): ResultAsync<void, DBError> {
    const prepared: ResultAsync<void, DBError> =
      this.selectedNoteId === noteId
        ? // Persist pending edits so they end up in the trash with the note.
          // Deselect before saving so a new edit can't save over the trashed copy
          this.flushEdits().map(() => this.clearSelection())
        : okAsync();

    return (
      prepared
        // Trash the stored copy, not ours, so edits saved by another tab survive
        .andThen(() =>
          trashStoredNote(noteId, getCurrentTime()).orTee((error) =>
            console.error("Failed to move note to trash:", error),
          ),
        )
        .andThen(() => this.refreshNotes())
    );
  }

  restoreNote(noteId: UUIDv4): ResultAsync<void, DBError> {
    // Restore the stored copy so a note deleted forever elsewhere stays gone.
    // Bump updatedAt so the restored note shows up at the top of the list
    return restoreStoredNote(noteId, getCurrentTime())
      .orTee((error) => console.error("Failed to restore note:", error))
      .andThen(() => this.refreshNotes());
  }

  /** Permanently deletes a note, if it's still in the trash */
  deleteNote(noteId: UUIDv4): ResultAsync<void, DBError> {
    return deleteTrashedNotes([noteId])
      .orTee((error) => console.error("Failed to delete note:", error))
      .andThen(() => this.refreshNotes());
  }

  /**
   * Permanently deletes the given notes, skipping any that have left the
   * trash since. Pass the IDs the user confirmed, not the current trash,
   * so notes trashed elsewhere in the meantime aren't swept up too
   */
  emptyTrash(noteIds: UUIDv4[]): ResultAsync<void, DBError> {
    return deleteTrashedNotes(noteIds)
      .orTee((error) => console.error("Failed to empty trash:", error))
      .andThen(() => this.refreshNotes());
  }

  /** Live and trashed notes together, e.g. for a full export */
  get allNotes(): Note[] {
    return [...this.notes, ...this.trash];
  }

  /** Adds new notes alongside the existing ones, leaving the selection alone */
  addNotes(notes: Note[]): ResultAsync<void, DBError> {
    return this.flushEdits()
      .andThen(() =>
        saveNotes(notes)
          .andTee(requestPersistentStorageOnce)
          .orTee((error) => console.error("Failed to add notes:", error)),
      )
      .andThen(() => this.refreshNotes());
  }

  /** Replaces every note, live and trashed, e.g. when restoring a backup */
  replaceAllNotes(notes: Note[]): ResultAsync<void, DBError> {
    return this.flushEdits()
      .andThen(() =>
        replaceAllNotes(notes.map((note) => ({ ...note })))
          .andTee(requestPersistentStorageOnce)
          .orTee((error) => console.error("Failed to replace notes:", error)),
      )
      .andThen(() => this.refreshNotes())
      .map(() => this.clearSelection());
  }

  updateActiveNote(field: EditableField, value: string): void {
    const note = this.activeNote;
    if (!note || note[field] === value) return;

    note[field] = value;
    note.updatedAt = getCurrentTime();
    this.moveNoteToFront(note);

    this.editRevision += 1;
    this.unsavedEditsPresent = true;
    this.saveScheduler.schedule();
  }

  saveActiveNote(): ResultAsync<void, DBError> {
    return this.flushEdits();
  }

  closeActiveNote(): ResultAsync<void, DBError> {
    return this.flushEdits().map(() => this.clearSelection());
  }

  selectNote(noteId: UUIDv4): ResultAsync<void, DBError> {
    return this.flushEdits().andTee(() => {
      if (this.notes.some(({ id }) => id === noteId)) {
        this.selectLoadedNote(noteId);
      }
    });
  }

  private flushEdits(): ResultAsync<void, DBError> {
    this.saveScheduler.cancel();
    if (!this.unsavedEditsPresent) return okAsync();

    this.saveInProgress ??= new ResultAsync(
      this.persistPendingEdits().finally(() => {
        this.saveInProgress = undefined;
      }),
    );
    return this.saveInProgress;
  }

  private async persistPendingEdits(): Promise<Result<void, DBError>> {
    while (this.unsavedEditsPresent) {
      const note = this.activeNote;
      if (!note) return ok();

      const noteId = note.id;
      const savedRevision = this.editRevision;
      const snapshot: Note = { ...note };

      // saves must be serialized - otherwise,
      // an older snapshot can overwrite a newer one
      // oxlint-disable-next-line no-await-in-loop
      const result = await saveNote(snapshot);

      if (result.isErr()) {
        console.error("Failed to save note:", result.error);
        this.scheduleSaveRetry();
        return result;
      }
      this.consecutiveSaveFailures = 0;
      requestPersistentStorageOnce();
      this.noteByteSizes.set(noteId, getStoredByteSize(snapshot));

      if (
        this.activeNote?.id === noteId &&
        this.editRevision === savedRevision
      ) {
        this.unsavedEditsPresent = false;
      }
    }

    // The in-memory list already reflects this save, and other contexts
    // are notified through the channel, so a full reload isn't needed
    this.sumByteSizes();
    return ok();
  }

  private refreshNotes(): ResultAsync<void, DBError> {
    this.refreshRequested = true;
    this.refreshInProgress ??= new ResultAsync(
      this.refreshPendingNotes().finally(() => {
        this.refreshInProgress = undefined;
      }),
    );
    return this.refreshInProgress;
  }

  private async refreshPendingNotes(): Promise<Result<void, DBError>> {
    let result: Result<void, DBError> = ok();
    while (this.refreshRequested) {
      this.refreshRequested = false;
      // keeps older reads from replacing newer state
      // oxlint-disable-next-line no-await-in-loop
      result = await this.loadNotes();
    }
    return result;
  }

  private async loadNotes(): Promise<Result<void, DBError>> {
    const result = await getAllNotes();
    if (result.isErr()) {
      console.error("Failed to load notes:", result.error);
      return err(result.error);
    }
    if (this.refreshRequested) return ok();

    const live: Note[] = [];
    const trashed: Note[] = [];
    for (const note of result.value) {
      (isTrashed(note) ? trashed : live).push(note);
    }
    this.trash = trashed.toSorted(
      (left, right) => (right.deletedAt ?? 0) - (left.deletedAt ?? 0),
    );

    const draft = this.unsavedEditsPresent ? this.activeNote : null;
    if (draft) {
      // Local unsaved edits win, including when a peer deletes or trashes
      // the note. Its next save will persist the draft (without `deletedAt`)
      // and notify the other contexts
      this.notes = [draft, ...live.filter(({ id }) => id !== draft.id)];
      this.trash = this.trash.filter(({ id }) => id !== draft.id);
    } else {
      this.notes = live;
      if (this.selectedNoteId && !this.activeNote) this.clearSelection();
    }

    this.measureAllNotes();
    return ok();
  }

  // Backs off exponentially so a persistent error (e.g. a full quota)
  // doesn't retry every second; any new edit resumes normal debouncing
  private scheduleSaveRetry(): void {
    const delayMs = Math.min(
      SAVE_DEBOUNCE_DELAY_MS * 2 ** this.consecutiveSaveFailures,
      MAX_SAVE_RETRY_DELAY_MS,
    );
    this.consecutiveSaveFailures += 1;
    this.saveScheduler.retry(delayMs);
  }

  // Trashed notes still take up storage, so they count too
  private measureAllNotes(): void {
    this.noteByteSizes.clear();
    for (const note of this.allNotes) {
      this.noteByteSizes.set(note.id, getStoredByteSize(note));
    }
    this.sumByteSizes();
  }

  private sumByteSizes(): void {
    let total = 0;
    for (const size of this.noteByteSizes.values()) total += size;
    this.byteSize = total;
  }

  private restoreSelection(): void {
    const noteId = variables.local.get(ACTIVE_NOTE_ID_STORAGE_KEY);
    if (isValidUUID(noteId) && this.notes.some((note) => note.id === noteId)) {
      this.selectLoadedNote(noteId);
    }
  }

  private selectLoadedNote(noteId: UUIDv4): void {
    this.selectedNoteId = noteId;
    variables.local.set(ACTIVE_NOTE_ID_STORAGE_KEY, noteId);
    this.unsavedEditsPresent = false;
    this.editRevision = 0;
  }

  private clearSelection(): void {
    this.saveScheduler.cancel();
    this.selectedNoteId = null;
    variables.local.set(ACTIVE_NOTE_ID_STORAGE_KEY, null);
    this.unsavedEditsPresent = false;
    this.editRevision = 0;
  }

  private moveNoteToFront(note: Note): void {
    const index = this.notes.findIndex(({ id }) => id === note.id);
    if (index > 0) {
      this.notes.splice(index, 1);
      this.notes.unshift(note);
    }
  }
}

let notekeeper!: Notekeeper;

export function init(): ResultAsync<void, DBError> {
  const instance = new Notekeeper();
  return instance.start().andTee(() => {
    notekeeper = instance;
  });
}

export { notekeeper };
