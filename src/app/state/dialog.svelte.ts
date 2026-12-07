import type { Component } from "svelte";

/**
 * Props every dialog receives. Calling `close()` without a result counts as
 * a dismissal, and resolves `openDialog` with `null`
 */
export type DialogProps<R = never> = {
  close: (result?: R) => void;
};

type ResultOf<P> = P extends DialogProps<infer R> ? R : never;

type OwnProps<P> = Omit<P, "close">;

/** A dialog component, with its own props erased to share one slot */
type AnyDialog = Component<DialogProps<never>>;

type OpenDialog = {
  component: AnyDialog;
  props: object;
  resolve: (result: unknown) => void;
};

let current = $state.raw<OpenDialog | null>(null);

export const dialogState = {
  get current() {
    return current;
  },
  get open() {
    return current !== null;
  },
};

/**
 * Shows `component` as the app's dialog, and resolves with the result it
 * closes with. Resolves with `null` straight away when a dialog is already
 * open, since only one shows at a time
 */
export function openDialog<P extends DialogProps<never>>(
  component: Component<P>,
  props: OwnProps<P>,
): Promise<ResultOf<P> | null> {
  if (current !== null) return Promise.resolve(null);

  return new Promise((resolve) => {
    current = {
      component: component as unknown as AnyDialog,
      props,
      resolve: (result) => resolve((result ?? null) as ResultOf<P> | null),
    };
  });
}

export function closeDialog(result?: unknown): void {
  const closing = current;
  current = null;
  closing?.resolve(result);
}
