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
  /** What the dialog closed with, held until it has left the page */
  result?: unknown;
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
 *
 * Resolves only once the dialog has left the page and focus is back where it
 * was, so callers can move focus themselves. Until then the closing animation
 * is still playing, and the page under it can't take focus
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
  if (current === null) return;
  current.result = result;
  current = null;
}

/** Called by a dialog once it has left the page, to resolve `openDialog` */
export function settleDialog(dialog: OpenDialog | null): void {
  dialog?.resolve(dialog.result);
}
