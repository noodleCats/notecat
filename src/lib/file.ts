import { hasTextExtension } from "./filename";

const TEXT_FILE_TYPES = new Set(["text/plain", "text/markdown"]);

export function isZipFile(file: File): boolean {
  // Windows reports zips as `application/x-zip-compressed`
  return /\.zip$/iu.test(file.name) || /zip/u.test(file.type);
}

export function isTextFile(file: File): boolean {
  return hasTextExtension(file.name) || TEXT_FILE_TYPES.has(file.type);
}

export function downloadFile(file: Blob, filename: string) {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = filename;
  anchor.click();

  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function pickFile(accept: string): Promise<File | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.style.position = "fixed";
    input.style.left = "-9999px";
    document.body.append(input);

    let settled = false;
    let fallbackId: number | undefined;

    const finalize = (file: File | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(fallbackId);
      window.removeEventListener("focus", onWindowFocus);
      input.remove();
      resolve(file);
    };

    // Not every browser fires `cancel`, but the window regains focus when
    // the dialog closes either way. `change` can land just after that, so
    // give it a moment before treating the dialog as dismissed
    const onWindowFocus = () => {
      fallbackId = window.setTimeout(
        () => finalize(input.files?.[0] ?? null),
        1000,
      );
    };

    input.addEventListener("change", () => finalize(input.files?.[0] ?? null), {
      once: true,
    });
    input.addEventListener("cancel", () => finalize(null), { once: true });
    window.addEventListener("focus", onWindowFocus, { once: true });
    input.click();
  });
}
