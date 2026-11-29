import { type DBSchema, type IDBPDatabase, openDB } from "idb";
import { errAsync, ResultAsync } from "neverthrow";
import type { Note } from "@/shared/note";
import type { UUIDv4 } from "@/shared/uuid";

export const NOTES_DB_NAME = "NotecatStorage";
export const NOTES_STORE_NAME = "notes";

const DB_VERSION = 1;

export interface NotesDatabase extends DBSchema {
  [NOTES_STORE_NAME]: {
    key: UUIDv4;
    value: Note;
  };
}

export type NotesDB = IDBPDatabase<NotesDatabase>;
export type DBError =
  | { type: "open-failed"; cause: unknown }
  | { type: "query-failed"; op: string; cause: unknown }
  | { type: "not-found"; id: UUIDv4 }
  | { type: "malformed"; id?: UUIDv4 };

function causeOf(cause: unknown): string {
  return cause instanceof Error ? `: ${cause.message}` : "";
}

/** Human-readable description of a `DBError`, e.g. for logs or error screens */
export function describeDBError(error: DBError): string {
  switch (error.type) {
    case "open-failed":
      return `Could not open the notes database${causeOf(error.cause)}`;
    case "query-failed":
      return `Database operation '${error.op}' failed${causeOf(error.cause)}`;
    case "not-found":
      return `Note ${error.id} was not found`;
    case "malformed":
      return error.id
        ? `Stored note ${error.id} is malformed`
        : "Note storage contains malformed notes";
  }
}

let db: ResultAsync<NotesDB, DBError> | null = null;

const safeOpen = ResultAsync.fromThrowable(
  () =>
    openDB<NotesDatabase>(NOTES_DB_NAME, DB_VERSION, {
      upgrade(database, oldVersion) {
        if (oldVersion < 1) database.createObjectStore(NOTES_STORE_NAME);
      },
    }),
  (cause): DBError => ({ type: "open-failed", cause }),
);

export function getDatabase(): ResultAsync<NotesDB, DBError> {
  db ??= safeOpen().orElse((e) => {
    db = null;
    return errAsync(e);
  });

  return db;
}
