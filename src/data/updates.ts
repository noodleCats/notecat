async function registerServiceWorker(
  container: ServiceWorkerContainer,
  scriptUrl: string,
): Promise<void> {
  await new Promise((resolve) => {
    window.addEventListener("load", resolve, { once: true });
  });
  await container.register(scriptUrl);
}

async function unregisterServiceWorker(
  container: ServiceWorkerContainer,
): Promise<void> {
  const registrations = await container.getRegistrations();
  await Promise.all(
    registrations.map((registration) => registration.unregister()),
  );
}

export async function configureServiceWorker(): Promise<void> {
  const container = navigator.serviceWorker;
  if (!container) return;

  await (import.meta.env.DEV
    ? unregisterServiceWorker(container)
    : registerServiceWorker(container, `${import.meta.env.BASE_URL}sw.js`));
}
