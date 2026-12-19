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

/** Trashing a note doesn't bump `updatedAt`, so this also counts `deletedAt` */
export function getLastChangeTime(note: Note): number {
  return Math.max(note.updatedAt, note.deletedAt ?? 0);
}

export function compareNewestFirst(left: Note, right: Note): number {
  return right.updatedAt - left.updatedAt || (left.id < right.id ? -1 : 1);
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
