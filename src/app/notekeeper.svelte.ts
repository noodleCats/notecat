import { type Result, ResultAsync, err, ok, okAsync } from "neverthrow";
import {
  type Note,
  arrangePins,
  compareNewestFirst,
  isPinned,
  isTrashed,
  newNote,
  pinnedFirst,
} from "@/shared/note";
import { type Timestamp, getCurrentTime } from "@/shared/timestamp";
import type { UUIDv4 } from "@/shared/uuid";
import {
  deleteTrashedNotes,
  getAllNotes,
  getNotes,
  mergeNotes,
  pinStoredNotes,
  replaceAllNotes,
  requestPersistentStorageOnce,
  restoreStoredNote,
  saveNote,
  saveNotes,
  trashStoredNote,
} from "@/data/storage";
import { mergeChanges, type ChangedNotes } from "@/data/channel";
import type { DBError } from "@/data/db";
import { variables } from "@/data/variables";
import { setupLifecycle } from "@/data/lifecycle";
import { createDebouncer } from "@/lib/debounce";
import { getByteSize } from "@/lib/stats";

const SAVE_DEBOUNCE_DELAY_MS = 1_000;
const MAX_SAVE_DEBOUNCE_DELAY_MS = 5_000;
const MAX_SAVE_RETRY_DELAY_MS = 60_000;

type EditableField = "title" | "content";

class Notekeeper {
  private selectedNoteId = $state<UUIDv4 | null>(null);
  private editRevision = 0;
  /** The active note as it was last saved */
  private savedCopy: Note | null = null;
  private consecutiveSaveFailures = $state(0);
  private saveInProgress: ResultAsync<void, DBError> | undefined;
  private saveScheduler = createDebouncer(
    () => void this.saveActiveNote(),
    SAVE_DEBOUNCE_DELAY_MS,
    MAX_SAVE_DEBOUNCE_DELAY_MS,
  );
  private refreshInProgress: ResultAsync<void, DBError> | undefined;
  private pendingRefresh: ChangedNotes | null = null;
  private refreshFailed = false;
  private noteByteSizes = new WeakMap<
    Note,
    { updatedAt: Timestamp; size: number }
  >();

  public notes = $state<Note[]>([]);
  public trash = $state<Note[]>([]);
  public activeNote = $derived(
    this.notes.find((note) => note.id === this.selectedNoteId) ?? null,
  );
  public unsavedEditsPresent = $state(false);
  public failingToSave = $derived(
    this.unsavedEditsPresent && this.consecutiveSaveFailures > 0,
  );
  public byteSize = $derived.by(() => this.measureAllNotes());

  start(): ResultAsync<void, DBError> {
    const cleanup = setupLifecycle({
      onNotesChanged: (changed) => void this.refreshNotes(changed),
      hasUnsavedEdits: () => this.unsavedEditsPresent,
      flushUnsavedEdits: () => void this.flushEdits(),
    });
    const dispose = () => {
      cleanup();
      this.saveScheduler.cancel();
    };
    import.meta.hot?.dispose(dispose);

    return this.refreshNotes("all")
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
        .andThen(() => this.refreshNotes([note.id]))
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
        .andThen(() => this.refreshNotes([noteId]))
    );
  }

  restoreNote(noteId: UUIDv4): ResultAsync<void, DBError> {
    // Restore the stored copy so a note deleted forever elsewhere stays gone.
    // Bump updatedAt so the restored note shows up at the top of the list
    return restoreStoredNote(noteId, getCurrentTime())
      .orTee((error) => console.error("Failed to restore note:", error))
      .andThen(() => this.refreshNotes([noteId]));
  }

  deleteNote(noteId: UUIDv4): ResultAsync<void, DBError> {
    return deleteTrashedNotes([noteId])
      .orTee((error) => console.error("Failed to delete note:", error))
      .andThen(() => this.refreshNotes([noteId]));
  }

  /**
   * Pass the IDs the user confirmed, not the current trash, so notes trashed
   * elsewhere in the meantime aren't swept up too
   */
  emptyTrash(noteIds: UUIDv4[]): ResultAsync<void, DBError> {
    return deleteTrashedNotes(noteIds)
      .orTee((error) => console.error("Failed to empty trash:", error))
      .andThen(() => this.refreshNotes(noteIds));
  }

  /**
   * Puts the note at `index` among the pinned ones, or unpins it when that's
   * `null`
   */
  movePin(noteId: UUIDv4, index: number | null): ResultAsync<void, DBError> {
    const pinIndexes = arrangePins(
      pinnedFirst(this.notes.filter(isPinned)),
      noteId,
      index,
    );

    // A save that's already under way could otherwise overwrite the pin
    const prepared: ResultAsync<void, DBError> =
      this.selectedNoteId !== null && pinIndexes.has(this.selectedNoteId)
        ? this.flushEdits()
        : okAsync();

    return prepared
      .andThen(() =>
        pinStoredNotes(pinIndexes).orTee((error) =>
          console.error("Failed to change pins:", error),
        ),
      )
      .andThen(() => this.refreshNotes([...pinIndexes.keys()]));
  }

  get allNotes(): Note[] {
    return [...this.notes, ...this.trash];
  }

  addNotes(notes: Note[]): ResultAsync<void, DBError> {
    return this.flushEdits()
      .andThen(() =>
        saveNotes(notes)
          .andTee(requestPersistentStorageOnce)
          .orTee((error) => console.error("Failed to add notes:", error)),
      )
      .andThen(() => this.refreshNotes(notes.map(({ id }) => id)));
  }

  mergeNotes(notes: Note[]): ResultAsync<void, DBError> {
    return this.flushEdits()
      .andThen(() =>
        mergeNotes(notes)
          .andTee(requestPersistentStorageOnce)
          .orTee((error) => console.error("Failed to merge notes:", error)),
      )
      .andThen(() => this.refreshNotes(notes.map(({ id }) => id)));
  }

  /** Deletes every note, including the trash, and stores the given ones instead */
  replaceNotes(notes: Note[]): ResultAsync<void, DBError> {
    return (
      this.flushEdits()
        // Deselect before replacing so a new edit can't bring the old note back
        .map(() => this.clearSelection())
        .andThen(() =>
          replaceAllNotes(notes)
            .andTee(requestPersistentStorageOnce)
            .orTee((error) => console.error("Failed to replace notes:", error)),
        )
        .andThen(() => this.refreshNotes("all"))
    );
  }

  updateActiveNote(field: EditableField, value: string): void {
    const note = this.activeNote;
    if (!note || note[field] === value) return;

    if (!this.unsavedEditsPresent) this.savedCopy = { ...note };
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

  /**
   * Puts the active note back to how it was last saved. Works even when the
   * database doesn't, so a failing save can always be given up on
   */
  async discardEdits(): Promise<void> {
    await this.saveInProgress;
    this.saveScheduler.cancel();

    const note = this.activeNote;
    if (!this.unsavedEditsPresent || !note || !this.savedCopy) return;

    Object.assign(note, this.savedCopy);
    this.notes = this.notes.toSorted(compareNewestFirst);
    this.savedCopy = null;
    this.unsavedEditsPresent = false;
    this.consecutiveSaveFailures = 0;

    void this.refreshNotes([note.id]);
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
      this.savedCopy = snapshot;
      requestPersistentStorageOnce();

      if (
        this.activeNote?.id === noteId &&
        this.editRevision === savedRevision
      ) {
        this.unsavedEditsPresent = false;
      }
    }

    // The in-memory list already reflects this save, and other contexts
    // are notified through the channel, so nothing needs to be reloaded
    return ok();
  }

  private refreshNotes(changed: ChangedNotes): ResultAsync<void, DBError> {
    this.pendingRefresh = mergeChanges(this.pendingRefresh, changed);
    this.refreshInProgress ??= new ResultAsync(
      this.refreshPendingNotes().finally(() => {
        this.refreshInProgress = undefined;
      }),
    );
    return this.refreshInProgress;
  }

  private async refreshPendingNotes(): Promise<Result<void, DBError>> {
    let result: Result<void, DBError> = ok();
    while (this.pendingRefresh !== null) {
      // After a failure it's unknown what was missed, so start over
      const changed = this.refreshFailed ? "all" : this.pendingRefresh;
      this.pendingRefresh = null;
      // keeps older reads from replacing newer state
      // oxlint-disable-next-line no-await-in-loop
      result = await this.loadNotes(changed);
    }
    return result;
  }

  private async loadNotes(
    changed: ChangedNotes,
  ): Promise<Result<void, DBError>> {
    const result = await (changed === "all"
      ? getAllNotes()
      : getNotes(changed));

    if (result.isErr()) {
      this.refreshFailed = true;
      console.error("Failed to load notes:", result.error);
      return err(result.error);
    }

    this.refreshFailed = false;
    if (this.pendingRefresh !== null) {
      // More changed while reading, so leave these notes to the next read too
      this.pendingRefresh = mergeChanges(this.pendingRefresh, changed);
      return ok();
    }

    const notes = this.keepDraft(
      changed === "all"
        ? result.value
        : this.replaceLoadedNotes(changed, result.value),
    );

    this.notes = notes.filter((note) => !isTrashed(note));
    this.trash = notes
      .filter(isTrashed)
      .toSorted(
        (left, right) => (right.deletedAt ?? 0) - (left.deletedAt ?? 0),
      );
    if (this.selectedNoteId && !this.activeNote) this.clearSelection();

    return ok();
  }

  /**
   * Every note, with the ones in `changed` swapped for their `stored` copies,
   * newest first. Those without a stored copy were deleted, and are left out
   */
  private replaceLoadedNotes(changed: UUIDv4[], stored: Note[]): Note[] {
    const changedIds = new Set(changed);
    return [
      ...this.allNotes.filter(({ id }) => !changedIds.has(id)),
      ...stored,
    ].toSorted(compareNewestFirst);
  }

  /**
   * Swaps the stored copy of the active note for ours while it has unsaved
   * edits. If another tab trashed or deleted it, the next save brings it back
   */
  private keepDraft(notes: Note[]): Note[] {
    const draft = this.unsavedEditsPresent ? this.activeNote : null;
    if (!draft) return notes;

    // Pins are saved separately, so saving an outdated one would undo the change
    const stored = notes.find(({ id }) => id === draft.id);
    if (stored) draft.pinIndex = stored.pinIndex;

    return [draft, ...notes.filter(({ id }) => id !== draft.id)];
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
  private measureAllNotes(): number {
    let total = 0;
    for (const note of this.allNotes) {
      const { updatedAt } = note;

      let measured = this.noteByteSizes.get(note);
      if (measured?.updatedAt !== updatedAt) {
        measured = { updatedAt, size: getByteSize(JSON.stringify(note)) };
        this.noteByteSizes.set(note, measured);
      }
      total += measured.size;
    }
    return total;
  }

  private restoreSelection(): void {
    const noteId = variables.activeNoteId.get();
    if (noteId !== null && this.notes.some((note) => note.id === noteId)) {
      this.selectLoadedNote(noteId);
    }
  }

  private selectLoadedNote(noteId: UUIDv4): void {
    this.selectedNoteId = noteId;
    variables.activeNoteId.set(noteId);
    this.unsavedEditsPresent = false;
    this.editRevision = 0;
  }

  private clearSelection(): void {
    this.saveScheduler.cancel();
    this.selectedNoteId = null;
    variables.activeNoteId.set(null);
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
