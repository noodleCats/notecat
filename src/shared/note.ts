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

  /** Position among the pinned notes, with 0 at the top. Set if pinned */
  pinIndex?: number;
  /** Set when the note is in the trash */
  deletedAt?: Timestamp;
}

export function isPinned(note: Note): boolean {
  return note.pinIndex !== undefined;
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

export function pinnedFirst(notes: Note[]): Note[] {
  const pinned = notes.filter(isPinned).toSorted(
    (left, right) =>
      (left.pinIndex ?? 0) - (right.pinIndex ?? 0) ||
      // Restoring a note from the trash can leave two pins with the same index
      (left.id < right.id ? -1 : 1),
  );
  return [...pinned, ...notes.filter((note) => !isPinned(note))];
}

/**
 * Moves a note to `index` among the pinned ones, or unpins it if `index` is
 * `null`. Only returns the pin indexes that changed. `pinned` must be sorted
 */
export function arrangePins(
  pinned: Note[],
  noteId: UUIDv4,
  index: number | null,
): Map<UUIDv4, number | null> {
  if (index === null) return new Map([[noteId, null]]);

  const current = new Map(pinned.map((note) => [note.id, note.pinIndex]));
  const order = [...current.keys()]
    .filter((id) => id !== noteId)
    .toSpliced(index, 0, noteId);

  return new Map(
    order
      .map((id, position) => [id, position] as const)
      .filter(([id, position]) => current.get(id) !== position),
  );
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

function isValidPinIndex(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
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
    pinIndex: note.pinIndex === undefined || isValidPinIndex(note.pinIndex),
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
