// Side effect import to load CSS
// oxlint-disable-next-line import/no-unassigned-import
import "@/app.css";

import { Result, ResultAsync } from "neverthrow";
import { mount } from "svelte";
import { init } from "@/app/notekeeper.svelte";
import { describeDBError } from "@/data/db";
import App from "@/views/App.svelte";
import ErrorScreen from "@/views/ErrorScreen.svelte";

declare global {
  interface Window {
    __loadingTimer: ReturnType<typeof setTimeout>;
  }
}

// oxlint-disable-next-line typescript/no-non-null-assertion
const MOUNT_TARGET = document.querySelector<HTMLElement>("#app")!;

function configureServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  if (import.meta.env.DEV) {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) =>
        Promise.all(
          registrations.map((registration) => registration.unregister()),
        ),
      );
    return;
  }

  window.addEventListener("load", () => {
    const base = import.meta.env.BASE_URL;
    navigator.serviceWorker.register(`${base}sw.js`);
  });
}

function hideLoader() {
  const loadingScreen = document.querySelector<HTMLElement>("#loading");
  if (!loadingScreen) return;

  if (loadingScreen.style.opacity === "0") {
    loadingScreen.remove();
    return;
  }

  loadingScreen.style.transition = "opacity 0.15s ease-out";
  loadingScreen.style.opacity = "0";
  setTimeout(() => loadingScreen.remove(), 150);
}

function toError(value: unknown): Error {
  return value instanceof Error ? value : new Error(String(value));
}

function mountApp() {
  // oxlint-disable-next-line no-underscore-dangle
  clearTimeout(window.__loadingTimer);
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
const safeConfigureServiceWorker = Result.fromThrowable(
  configureServiceWorker,
  toError,
);
const safeInit = ResultAsync.fromThrowable(async () => init(), toError);
const safeMountApp = Result.fromThrowable(mountApp, toError);
const safeMountErrorScreen = Result.fromThrowable(mountErrorScreen, toError);

function launch(): ResultAsync<void, Error> {
  return safeConfigureServiceWorker()
    .asyncAndThen(safeInit)
    .andThen((result) =>
      result.mapErr(
        (error) =>
          new Error(`Failed to load notes: ${describeDBError(error)}`, {
            cause: error,
          }),
      ),
    )
    .andThen(safeMountApp);
}

await launch()
  .orElse(safeMountErrorScreen)
  .match(hideLoader, (error) => {
    hideLoader();
    console.error("Failed to show error screen:", error);
  });
