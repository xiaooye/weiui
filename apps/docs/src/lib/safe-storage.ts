/**
 * `localStorage` that never throws. With storage disabled the browser throws `SecurityError` from
 * the `window.localStorage` getter itself; a full or blocked store throws from `setItem`. In every
 * such case a read answers `null` and a write is dropped, so the preference lasts for the page only.
 * Only the storage call is guarded; nothing else runs inside the `try`.
 */
export function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Not remembered; the choice still applies to this page.
  }
}

export function removeStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing stored that could be removed.
  }
}
