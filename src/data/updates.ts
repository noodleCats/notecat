type UpdateHandler = (apply: () => void) => void;

function applyUpdate(
  container: ServiceWorkerContainer,
  registration: ServiceWorkerRegistration,
): void {
  const { waiting } = registration;
  if (!waiting) {
    window.location.reload();
    return;
  }

  container.addEventListener(
    "controllerchange",
    () => window.location.reload(),
    { once: true },
  );

  // oxlint-disable-next-line unicorn/require-post-message-target-origin
  waiting.postMessage({ type: "SKIP_WAITING" });
}

function watchForUpdates(
  container: ServiceWorkerContainer,
  registration: ServiceWorkerRegistration,
  onUpdate: UpdateHandler,
): void {
  const notifyIfWaiting = () => {
    if (!registration.waiting || !registration.active) return;
    onUpdate(() => applyUpdate(container, registration));
  };
  const trackInstalling = () => {
    registration.installing?.addEventListener("statechange", notifyIfWaiting);
  };

  notifyIfWaiting();
  trackInstalling();
  registration.addEventListener("updatefound", trackInstalling);

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    registration
      .update()
      .catch((error: unknown) =>
        console.warn("Could not check for updates:", error),
      );
  });
}

async function registerServiceWorker(
  container: ServiceWorkerContainer,
  scriptUrl: string,
  onUpdate: UpdateHandler,
): Promise<void> {
  await new Promise((resolve) => {
    window.addEventListener("load", resolve, { once: true });
  });
  const registration = await container.register(scriptUrl);
  watchForUpdates(container, registration, onUpdate);
}

async function unregisterServiceWorker(
  container: ServiceWorkerContainer,
): Promise<void> {
  const registrations = await container.getRegistrations();
  await Promise.all(
    registrations.map((registration) => registration.unregister()),
  );
}

export async function configureServiceWorker(
  onUpdate: UpdateHandler,
): Promise<void> {
  const container = navigator.serviceWorker;
  if (!container) return;

  await (import.meta.env.DEV
    ? unregisterServiceWorker(container)
    : registerServiceWorker(
        container,
        `${import.meta.env.BASE_URL}sw.js`,
        onUpdate,
      ));
}
