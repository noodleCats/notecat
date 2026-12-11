import {
  getCurrentTime,
  isValidTimestamp,
  type Timestamp,
} from "@/shared/timestamp";
import { getRandomUUID, isValidUUID, type UUIDv4 } from "@/shared/uuid";

export interface Note {
  id: UUIDv4;
  title: string;
  content: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;

  /** Set when the note is in the trash */
  deletedAt?: Timestamp;
}

export function isTrashed(note: Note): boolean {
  return note.deletedAt !== undefined;
}

export function newNote(title = "Untitled", content = ""): Note {
  const now = getCurrentTime();
  return {
    id: getRandomUUID(),
    title,
    content,
    createdAt: now,
    updatedAt: now,
  };
}

/** Names of the fields that are missing or invalid, empty for a valid note */
export function getInvalidNoteFields(value: unknown): (keyof Note)[] {
  const note: Partial<Record<keyof Note, unknown>> =
    typeof value === "object" && value !== null ? value : {};

  const validity: Record<keyof Note, boolean> = {
    id: isValidUUID(note.id),
    title: typeof note.title === "string",
    content: typeof note.content === "string",
    createdAt: isValidTimestamp(note.createdAt),
    updatedAt: isValidTimestamp(note.updatedAt),
    deletedAt: note.deletedAt === undefined || isValidTimestamp(note.deletedAt),
  };

  return (Object.keys(validity) as (keyof Note)[]).filter(
    (field) => !validity[field],
  );
}

export function isNote(value: unknown): value is Note {
  return getInvalidNoteFields(value).length === 0;
}

export function isNoteArray(value: unknown): value is Note[] {
  return Array.isArray(value) && value.every((note) => isNote(note));
}
