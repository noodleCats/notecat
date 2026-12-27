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

type DBErrorDetails =
  | { type: "open-failed"; cause: unknown }
  | { type: "query-failed"; op: string; cause: unknown }
  | { type: "not-found"; id: UUIDv4 }
  | { type: "malformed"; id: UUIDv4; invalidFields: (keyof Note)[] };

function causeOf(cause: unknown): string {
  // Some browsers leave the message of a `DOMException` empty
  return cause instanceof Error ? `: ${cause.message || cause.name}` : "";
}

function describeDetails(details: DBErrorDetails): string {
  switch (details.type) {
    case "open-failed":
      return `Could not open the notes database${causeOf(details.cause)}`;
    case "query-failed":
      return `Database operation '${details.op}' failed${causeOf(details.cause)}`;
    case "not-found":
      return `Note ${details.id} was not found`;
    case "malformed":
      return `Stored note ${details.id} is malformed (missing or invalid: ${details.invalidFields.join(", ")})`;
  }
}

export class DBError extends Error {
  static {
    // On the prototype rather than each instance, because V8 reads the name
    // for the stack's first line before instance fields are set
    this.prototype.name = "DBError";
  }

  readonly type: DBErrorDetails["type"];

  constructor(details: DBErrorDetails) {
    super(
      describeDetails(details),
      "cause" in details ? { cause: details.cause } : undefined,
    );
    this.type = details.type;
  }
}

let db: ResultAsync<NotesDB, DBError> | null = null;

const safeOpen = ResultAsync.fromThrowable(
  () =>
    openDB<NotesDatabase>(NOTES_DB_NAME, DB_VERSION, {
      upgrade(database, oldVersion) {
        if (oldVersion < 1) database.createObjectStore(NOTES_STORE_NAME);
      },
      // The browser can close the connection by itself, e.g. after a disk error.
      // It can't be used again after that, so the next query opens a new one
      terminated() {
        console.warn("The notes database was closed by the browser");
        db = null;
      },
    }),
  (cause) => new DBError({ type: "open-failed", cause }),
);

export function getDatabase(): ResultAsync<NotesDB, DBError> {
  db ??= safeOpen().orElse((e) => {
    db = null;
    return errAsync(e);
  });

  return db;
}
