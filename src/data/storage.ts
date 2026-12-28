import { err, ok, ResultAsync } from "neverthrow";
import { DBError, getDatabase, NOTES_STORE_NAME, type NotesDB } from "./db";
import { notifyNotesChanged } from "./channel";
import {
  compareNewestFirst,
  getInvalidNoteFields,
  getLastChangeTime,
  isNote,
  isTrashed,
  type Note,
} from "@/shared/note";
import { type Timestamp } from "@/shared/timestamp";
import { type UUIDv4 } from "@/shared/uuid";

type PersistenceStatus = "granted" | "denied" | "unavailable";

function query<T>(
  op: string,
  run: (db: NotesDB) => Promise<T>,
): ResultAsync<T, DBError> {
  return getDatabase().andThen(
    ResultAsync.fromThrowable(
      run,
      (cause) => new DBError({ type: "query-failed", op, cause }),
    ),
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
 * Callers should only ask once there's user data worth keeping, since Firefox
 * shows a permission prompt for it
 */
export function requestPersistentStorageOnce(): void {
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

/** Notes are reloaded often, so each malformed one is only logged once */
const loggedMalformedIds = new Set<UUIDv4>();

function logMalformedNote(id: UUIDv4, invalidFields: (keyof Note)[]): void {
  if (loggedMalformedIds.has(id)) return;
  loggedMalformedIds.add(id);
  console.error(
    "Skipped malformed note:",
    new DBError({ type: "malformed", id, invalidFields }),
  );
}

function withoutMalformed(noteIds: UUIDv4[], notes: Note[]): Note[] {
  return notes.filter((note, index) => {
    const invalidFields = getInvalidNoteFields(note);
    if (invalidFields.length === 0) return true;

    logMalformedNote(noteIds[index], invalidFields);
    return false;
  });
}

/**
 * Reads every note, newest first. Malformed ones are logged and left out,
 * but stay in the database, so one bad record can't block the rest
 */
export function getAllNotes(): ResultAsync<Note[], DBError> {
  return query("getAll", async (db) => {
    const { store } = db.transaction(NOTES_STORE_NAME);
    // Both are ordered by key, so the indexes line up. A malformed note
    // might not contain its own ID, which is why the keys are needed
    const [noteIds, notes] = await Promise.all([
      store.getAllKeys(),
      store.getAll(),
    ]);

    return withoutMalformed(noteIds, notes).toSorted(compareNewestFirst);
  });
}

/**
 * Reads the given notes, in no particular order. Ones that don't exist are
 * left out, and so are malformed ones (like in `getAllNotes`)
 */
export function getNotes(noteIds: UUIDv4[]): ResultAsync<Note[], DBError> {
  return query("getMany", async (db) => {
    const { store } = db.transaction(NOTES_STORE_NAME);
    const stored = await Promise.all(
      noteIds.map(async (noteId) => ({
        noteId,
        note: await store.get(noteId),
      })),
    );

    return stored.flatMap(({ noteId, note }) =>
      note === undefined ? [] : withoutMalformed([noteId], [note]),
    );
  });
}

export function getNote(noteId: UUIDv4): ResultAsync<Note, DBError> {
  return query("get", (db) => db.get(NOTES_STORE_NAME, noteId)).andThen(
    (note) => {
      if (note === undefined)
        return err(new DBError({ type: "not-found", id: noteId }));

      const invalidFields = getInvalidNoteFields(note);
      if (invalidFields.length > 0)
        return err(
          new DBError({ type: "malformed", id: noteId, invalidFields }),
        );
      return ok(note);
    },
  );
}

export function saveNote(note: Note): ResultAsync<void, DBError> {
  return query("put", async (db) => {
    await db.put(NOTES_STORE_NAME, note, note.id);
  }).andTee(() => notifyNotesChanged([note.id]));
}

/**
 * Applies `update` to the stored notes in a single transaction, so changes made
 * by other tabs aren't overwritten. Notes are skipped if they don't exist or if
 * `update` returns `null`. Resolves to the IDs of the updated notes.
 */
function updateStoredNotes(
  noteIds: UUIDv4[],
  update: (note: Note) => Note | null,
): ResultAsync<UUIDv4[], DBError> {
  return query("update", async (db) => {
    const transaction = db.transaction(NOTES_STORE_NAME, "readwrite");
    const stored = await Promise.all(
      noteIds.map((noteId) => transaction.store.get(noteId)),
    );

    const updated = stored
      .map((note) => (note && isNote(note) ? update(note) : null))
      .filter((note) => note !== null);
    await Promise.all(
      updated.map((note) => transaction.store.put(note, note.id)),
    );

    await transaction.done;
    return updated.map(({ id }) => id);
  }).andTee((writtenIds) => {
    if (writtenIds.length > 0) notifyNotesChanged(writtenIds);
  });
}

export function trashStoredNote(
  noteId: UUIDv4,
  deletedAt: Timestamp,
): ResultAsync<UUIDv4[], DBError> {
  return updateStoredNotes([noteId], (note) =>
    isTrashed(note) ? null : { ...note, deletedAt },
  );
}

export function restoreStoredNote(
  noteId: UUIDv4,
  updatedAt: Timestamp,
): ResultAsync<UUIDv4[], DBError> {
  return updateStoredNotes([noteId], (note) => {
    if (!isTrashed(note)) return null;

    const { deletedAt: _, ...restored } = note;
    return { ...restored, updatedAt };
  });
}

export function pinStoredNotes(
  pinIndexes: Map<UUIDv4, number | null>,
): ResultAsync<UUIDv4[], DBError> {
  return updateStoredNotes([...pinIndexes.keys()], (note) => {
    if (isTrashed(note)) return null;

    const { pinIndex: _, ...unpinned } = note;
    const pinIndex = pinIndexes.get(note.id) ?? null;
    return pinIndex === null ? unpinned : { ...unpinned, pinIndex };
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
    return trashedIds;
  })
    .andTee((deletedIds) => {
      if (deletedIds.length > 0) notifyNotesChanged(deletedIds);
    })
    .map((deletedIds) => deletedIds.length);
}

/** Uses a single transaction, so it's all or nothing */
export function saveNotes(notes: Note[]): ResultAsync<void, DBError> {
  return query("putMany", async (db) => {
    const transaction = db.transaction(NOTES_STORE_NAME, "readwrite");

    await Promise.all(
      notes.map((note) => transaction.store.put(note, note.id)),
    );

    await transaction.done;
  }).andTee(() => notifyNotesChanged(notes.map(({ id }) => id)));
}

/**
 * Adds the given notes to the stored ones. When a note is already stored, the
 * copy that changed last is kept, or the stored one if they're equally old.
 */
export function mergeNotes(notes: Note[]): ResultAsync<void, DBError> {
  return query("merge", async (db) => {
    const transaction = db.transaction(NOTES_STORE_NAME, "readwrite");
    const stored = await Promise.all(
      notes.map(({ id }) => transaction.store.get(id)),
    );

    const newer = notes.filter((note, index) => {
      const existing = stored[index];
      return (
        existing === undefined ||
        !isNote(existing) ||
        getLastChangeTime(note) > getLastChangeTime(existing)
      );
    });

    await Promise.all(
      newer.map((note) => transaction.store.put(note, note.id)),
    );

    await transaction.done;
    return newer.map(({ id }) => id);
  })
    .andTee((writtenIds) => {
      if (writtenIds.length > 0) notifyNotesChanged(writtenIds);
    })
    .map(() => undefined);
}

/**
 * Deletes every stored note, even malformed ones, and stores the given ones
 * instead. Uses a single transaction, so a failure leaves the old notes intact
 */
export function replaceAllNotes(notes: Note[]): ResultAsync<void, DBError> {
  return query("replaceAll", async (db) => {
    const transaction = db.transaction(NOTES_STORE_NAME, "readwrite");

    await Promise.all([
      transaction.store.clear(),
      ...notes.map((note) => transaction.store.put(note, note.id)),
    ]);

    await transaction.done;
  }).andTee(() => notifyNotesChanged("all"));
}
