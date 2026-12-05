import { err, ok, ResultAsync } from "neverthrow";
import {
  type DBError,
  getDatabase,
  NOTES_STORE_NAME,
  type NotesDB,
} from "./db";
import { notifyNotesChanged } from "./channel";
import { isNote, isNoteArray, isTrashed, type Note } from "@/shared/note";
import { type Timestamp } from "@/shared/timestamp";
import { type UUIDv4 } from "@/shared/uuid";

type PersistenceStatus = "granted" | "denied" | "unavailable";

/**
 * Runs `run` against the opened database, turning both open failures and
 * anything `run` throws (sync or async) into a `DBError`
 */
function query<T>(
  op: string,
  run: (db: NotesDB) => Promise<T>,
): ResultAsync<T, DBError> {
  return getDatabase().andThen(
    ResultAsync.fromThrowable(run, (cause): DBError => ({
      type: "query-failed",
      op,
      cause,
    })),
  );
}

function requestPersistentStorage(): ResultAsync<PersistenceStatus, unknown> {
  return ResultAsync.fromThrowable(
    async (): Promise<PersistenceStatus> => {
      if (!navigator.storage || !navigator.storage.persist)
        return "unavailable";
      if (await navigator.storage.persisted()) return "granted";
      return (await navigator.storage.persist()) ? "granted" : "denied";
    },
    (cause) => cause,
  )();
}

let persistenceRequested = false;

/**
 * Asks for persistent storage the first time something is saved, so the
 * request (and Firefox's permission prompt) only happens once there's actual
 * data to store. Runs at most once per page load, unless the request fails
 */
function requestPersistentStorageOnce(): void {
  if (persistenceRequested) return;
  persistenceRequested = true;

  void requestPersistentStorage().match(
    (status) => {
      if (status === "denied")
        console.warn(
          "Persistent storage was denied; locally stored notes may be removed if the browser needs to free space.",
        );
    },
    (error) => {
      persistenceRequested = false;
      console.warn("Could not request persistent storage:", error);
    },
  );
}

export function getAllNotes(): ResultAsync<Note[], DBError> {
  return query("getAll", (db) => db.getAll(NOTES_STORE_NAME)).andThen((notes) =>
    isNoteArray(notes)
      ? ok(notes.toSorted((left, right) => right.updatedAt - left.updatedAt))
      : err<never, DBError>({ type: "malformed" }),
  );
}

export function getNote(noteId: UUIDv4): ResultAsync<Note, DBError> {
  return query("get", (db) => db.get(NOTES_STORE_NAME, noteId)).andThen(
    (note) => {
      if (note === undefined)
        return err<never, DBError>({ type: "not-found", id: noteId });
      if (!isNote(note))
        return err<never, DBError>({ type: "malformed", id: noteId });
      return ok(note);
    },
  );
}

export function saveNote(note: Note): ResultAsync<void, DBError> {
  return query("put", async (db) => {
    await db.put(NOTES_STORE_NAME, note, note.id);
  })
    .andTee(notifyNotesChanged)
    .andTee(requestPersistentStorageOnce);
}

/**
 * Reads a note and writes back `update(note)` in one transaction, so the
 * change applies to the stored copy rather than a stale in-memory one.
 * Skips the write if the note is gone or `update` returns null.
 * Resolves to whether the note was written.
 */
function updateStoredNote(
  noteId: UUIDv4,
  update: (note: Note) => Note | null,
): ResultAsync<boolean, DBError> {
  return query("update", async (db) => {
    const transaction = db.transaction(NOTES_STORE_NAME, "readwrite");
    const stored = await transaction.store.get(noteId);

    const updated = stored && isNote(stored) ? update(stored) : null;
    if (updated) await transaction.store.put(updated, noteId);

    await transaction.done;
    return updated !== null;
  }).andTee((written) => {
    if (written) notifyNotesChanged();
  });
}

/** Moves a note to the trash, unless it's gone or already trashed */
export function trashStoredNote(
  noteId: UUIDv4,
  deletedAt: Timestamp,
): ResultAsync<boolean, DBError> {
  return updateStoredNote(noteId, (note) =>
    isTrashed(note) ? null : { ...note, deletedAt },
  );
}

/**
 * Takes a note out of the trash, unless it's gone (e.g. deleted forever by
 * another tab) or no longer trashed
 */
export function restoreStoredNote(
  noteId: UUIDv4,
  updatedAt: Timestamp,
): ResultAsync<boolean, DBError> {
  return updateStoredNote(noteId, (note) => {
    if (!isTrashed(note)) return null;
    const { deletedAt: _, ...restored } = note;
    return { ...restored, updatedAt };
  });
}

/**
 * Permanently deletes the given notes, skipping any that are no longer in
 * the trash (e.g. restored by another tab). The check and the delete share
 * one transaction, so a concurrent restore can't slip in between them.
 * Resolves to the number of notes deleted.
 */
export function deleteTrashedNotes(
  noteIds: UUIDv4[],
): ResultAsync<number, DBError> {
  return query("deleteTrashed", async (db) => {
    const transaction = db.transaction(NOTES_STORE_NAME, "readwrite");
    const stored = await Promise.all(
      noteIds.map((noteId) => transaction.store.get(noteId)),
    );

    const trashedIds = noteIds.filter((_, index) => {
      const note = stored[index];
      return note !== undefined && isNote(note) && isTrashed(note);
    });

    await Promise.all(
      trashedIds.map((noteId) => transaction.store.delete(noteId)),
    );

    await transaction.done;
    return trashedIds.length;
  }).andTee((deleted) => {
    if (deleted > 0) notifyNotesChanged();
  });
}

/** Writes several notes in one transaction, so it's all or nothing */
export function saveNotes(notes: Note[]): ResultAsync<void, DBError> {
  return query("putMany", async (db) => {
    const transaction = db.transaction(NOTES_STORE_NAME, "readwrite");

    await Promise.all(
      notes.map((note) => transaction.store.put(note, note.id)),
    );

    await transaction.done;
  })
    .andTee(notifyNotesChanged)
    .andTee(requestPersistentStorageOnce);
}

export function replaceAllNotes(notes: Note[]): ResultAsync<void, DBError> {
  return query("replaceAll", async (db) => {
    const transaction = db.transaction(NOTES_STORE_NAME, "readwrite");

    await Promise.all([
      transaction.store.clear(),
      ...notes.map((note) => transaction.store.put(note, note.id)),
    ]);

    await transaction.done;
  })
    .andTee(notifyNotesChanged)
    .andTee(requestPersistentStorageOnce);
}
