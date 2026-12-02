/**
 * Shared client navigation & stale-deployment error recovery helpers.
 * Used by both AppError (`src/app/error.tsx`) and GlobalError (`src/app/global-error.tsx`)
 * to distinguish recoverable chunk/DOM transition mismatches from persistent failures.
 */

export const AUTO_RELOAD_STORAGE_KEY = "zera:auto-reload-ts";
export const AUTO_RELOAD_COOLDOWN_MS = 15_000;

export function isRecoverableNavigationError(err: Error | undefined): boolean {
  if (!err) return false;
  const name = err.name || "";
  if (name === "ChunkLoadError" || name === "NotFoundError") {
    return true;
  }

  const msg = (err.message || "").toLowerCase();
  return (
    msg.includes("failed to find server action") ||
    msg.includes("chunkloaderror") ||
    msg.includes("loading chunk") ||
    msg.includes("loading css chunk") ||
    msg.includes("dynamically imported module") ||
    msg.includes("importing a module script failed") ||
    msg.includes("not a child of this node")
  );
}

export function shouldTriggerAutoReload(
  storageKey: string = AUTO_RELOAD_STORAGE_KEY,
  cooldownMs: number = AUTO_RELOAD_COOLDOWN_MS
): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    const last = Number(raw || "0");
    if (!Number.isFinite(last)) return true;
    return Date.now() - last > cooldownMs;
  } catch {
    return false;
  }
}

export function markAutoReloadTriggered(
  storageKey: string = AUTO_RELOAD_STORAGE_KEY
): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(storageKey, String(Date.now()));
  } catch {
    // Ignore restricted WebView storage errors
  }
}

export function reloadCurrentPage(): void {
  if (typeof window === "undefined") return;
  try {
    window.location.reload();
  } catch {
    // Ignore unimplemented reload errors in non-browser test environments (e.g. JSDOM)
  }
}
