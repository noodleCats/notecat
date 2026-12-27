// Side effect import to load CSS
// oxlint-disable-next-line import/no-unassigned-import
import "@/app.css";

import { Result, ResultAsync } from "neverthrow";
import { mount } from "svelte";
import { init } from "@/app/notekeeper.svelte";
import { loadMarkdownRenderer } from "./app/state/markdown.svelte";
import { updateState } from "./app/state/update.svelte";
import { configureServiceWorker } from "@/data/updates";
import App from "@/views/App.svelte";
import ErrorScreen from "@/views/ErrorScreen.svelte";

declare global {
  interface Window {
    /** Defined in `index.html`, next to the loading screen itself */
    hideLoader: () => void;
  }
}

// oxlint-disable-next-line typescript/no-non-null-assertion
const MOUNT_TARGET = document.querySelector<HTMLElement>("#app")!;

function toError(value: unknown): Error {
  return value instanceof Error ? value : new Error(String(value));
}

function mountApp() {
  mount(App, { target: MOUNT_TARGET });
}

function mountErrorScreen(error: Error) {
  // Clear whatever the app managed to render before it failed
  MOUNT_TARGET.replaceChildren();
  mount(ErrorScreen, {
    props: {
      title: "Notecat couldn't start",
      content:
        "Something went wrong while launching. Reloading the page usually fixes it.",
      error,
    },
    target: MOUNT_TARGET,
  });
}

// Turns anything unexpected (sync throws, rejections) into an Err too
const safeConfigureServiceWorker = ResultAsync.fromThrowable(
  configureServiceWorker,
  toError,
);
const safeInit = ResultAsync.fromThrowable(async () => init(), toError);
const safeMountApp = Result.fromThrowable(mountApp, toError);
const safeMountErrorScreen = Result.fromThrowable(mountErrorScreen, toError);

function launch(): ResultAsync<void, Error> {
  return safeInit()
    .andThen((result) =>
      result.mapErr(
        (error) =>
          new Error(`Failed to load notes: ${error.message}`, {
            cause: error,
          }),
      ),
    )
    .andThen(safeMountApp);
}

function preloadLazyModules() {
  // Import failures are left to the features, which try again when needed
  void Promise.allSettled([loadMarkdownRenderer(), import("@/lib/zip")]);
}

void safeConfigureServiceWorker((apply) => {
  updateState.apply = apply;
}).orTee((error) =>
  console.error("Failed to configure service worker:", error),
);

await launch()
  .andTee(preloadLazyModules)
  .orTee((error) => console.error("Failed to start:", error))
  .orElse(safeMountErrorScreen)
  .match(window.hideLoader, (error) => {
    window.hideLoader();
    console.error("Failed to show error screen:", error);
  });
