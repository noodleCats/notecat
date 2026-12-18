import type { UUIDv4 } from "@/shared/uuid";
import { NOTES_DB_NAME } from "./db";

/** IDs of the notes that were added, changed or removed */
export type ChangedNotes = UUIDv4[] | "all";

interface NotesChangedMessage {
  type: "notes-changed";
  changed: ChangedNotes;
}

const notesChannel =
  typeof BroadcastChannel === "undefined"
    ? undefined
    : new BroadcastChannel(`${NOTES_DB_NAME}:notes`);

import.meta.hot?.dispose(() => notesChannel?.close());

function isNotesChangedMessage(data: unknown): data is NotesChangedMessage {
  return (
    typeof data === "object" &&
    data !== null &&
    "type" in data &&
    data.type === "notes-changed" &&
    "changed" in data
  );
}

export function subscribeToNotesChanges(
  onChange: (changed: ChangedNotes) => void,
): () => void {
  const onMessage = ({ data }: MessageEvent<unknown>) => {
    if (isNotesChangedMessage(data)) onChange(data.changed);
  };
  notesChannel?.addEventListener("message", onMessage);
  return () => notesChannel?.removeEventListener("message", onMessage);
}

export function notifyNotesChanged(changed: ChangedNotes): void {
  const message: NotesChangedMessage = { type: "notes-changed", changed };
  try {
    // BroadcastChannel is already scoped to the origin
    // oxlint-disable-next-line unicorn/require-post-message-target-origin
    notesChannel?.postMessage(message);
  } catch (error) {
    console.warn("Could not notify other contexts of note changes:", error);
  }
}

export function mergeChanges(
  left: ChangedNotes | null,
  right: ChangedNotes,
): ChangedNotes {
  if (left === null) return right;
  if (left === "all" || right === "all") return "all";
  return [...new Set([...left, ...right])];
}
