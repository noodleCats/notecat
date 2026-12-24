import { variableStore } from "@/data/store";
import { isValidUUID, type UUIDv4 } from "@/shared/uuid";

interface Format<T> {
  /** Returns `null` if the stored string isn't a valid value */
  parse(raw: string): T | null;
  serialize(value: T): string;
}

interface Variable<T> {
  get: () => T;
  set: (value: T) => void;
}

interface VariableDefinition<T, Fallback> {
  scope: keyof typeof variableStore;
  key: string;
  format: Format<T>;
  fallback: Fallback;
}

function defineVariable<T>(
  definition: VariableDefinition<T, NoInfer<T>>,
): Variable<T>;
function defineVariable<T>(
  definition: VariableDefinition<T, null>,
): Variable<T | null>;
function defineVariable<T>({
  scope,
  key,
  format,
  fallback,
}: VariableDefinition<T, T | null>): Variable<T | null> {
  return {
    get() {
      const raw = variableStore[scope].get(key);
      return raw === null ? fallback : (format.parse(raw) ?? fallback);
    },
    set(value) {
      variableStore[scope].set(
        key,
        value === null || value === fallback ? null : format.serialize(value),
      );
    },
  };
}

function oneOf<const T extends string>(...options: T[]): Format<T> {
  return {
    parse: (raw) => options.find((option) => option === raw) ?? null,
    serialize: (value) => value,
  };
}

const boolean: Format<boolean> = {
  parse(raw: string) {
    switch (raw) {
      case "true":
        return true;
      case "false":
        return false;
      default:
        return null;
    }
  },
  serialize(value: boolean) {
    return value ? "true" : "false";
  },
};

const positiveNumber: Format<number> = {
  parse(raw) {
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? value : null;
  },
  serialize: (value) => value.toString(),
};

const uuid: Format<UUIDv4> = {
  parse: (raw) => (isValidUUID(raw) ? raw : null),
  serialize: (value) => value,
};

export const variables = {
  activeNoteId: defineVariable({
    scope: "local",
    key: "active-note-id",
    format: uuid,
    fallback: null,
  }),

  theme: defineVariable({
    scope: "local",
    key: "theme",
    format: oneOf("system", "light", "dark"),
    fallback: "system",
  }),

  editorFont: defineVariable({
    scope: "local",
    key: "editor-font",
    format: oneOf("system-ui", "monospace"),
    fallback: "system-ui",
  }),

  editorSpellcheck: defineVariable({
    scope: "local",
    key: "editor-spellcheck",
    format: boolean,
    fallback: false,
  }),

  byteSizeShown: defineVariable({
    scope: "local",
    key: "show-byte-size",
    format: boolean,
    fallback: false,
  }),

  sidebarWidth: defineVariable({
    scope: "local",
    key: "sidebar-width",
    format: positiveNumber,
    fallback: null,
  }),

  sidebarVisibility: defineVariable({
    scope: "session",
    key: "sidebar-visibility",
    format: oneOf("visible", "hidden"),
    fallback: "visible",
  }),

  scrollPosition: (noteId: UUIDv4) =>
    defineVariable({
      scope: "session",
      key: `scroll-position:${noteId}`,
      format: positiveNumber,
      fallback: 0,
    }),
};
