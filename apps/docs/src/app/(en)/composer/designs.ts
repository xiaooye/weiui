import {
  type Design,
  designJson,
  type Issue,
  parseDesign,
  revisionOf,
} from "@weiui/composer-engine";

/*
 * The designs a browser keeps: one record per design, the design file as text, under its own key.
 * Everything goes through a `Storage`-like object handed in, so nothing here touches `window` and
 * the tests pass a map. No call throws: a refusal says why, and the design in memory stays.
 */

export interface StorageLike {
  readonly length: number;
  key(index: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const RECORD_PREFIX = "weiui-composer:design:";
export const OPEN_KEY = "weiui-composer:open";
export const recordKey = (id: string) => `${RECORD_PREFIX}${id}`;
export const idOfKey = (key: string | null) =>
  key?.startsWith(RECORD_PREFIX) ? key.slice(RECORD_PREFIX.length) : undefined;

/** Why a write did not happen: storage is off (private mode, a policy), or full. */
export type StoreFailure = "unavailable" | "quota";
export type Stored = { ok: true; text: string } | { ok: false; reason: StoreFailure };

export type Entry =
  | { id: string; name: string; design: Design; text: string }
  | { id: string; name?: undefined; broken: readonly Issue[]; text: string };

/** The browser's storage, or `undefined` where reading or writing it throws. */
export function openStorage(get: () => StorageLike): StorageLike | undefined {
  try {
    const storage = get();
    const probe = `${RECORD_PREFIX}probe`;
    storage.setItem(probe, "1");
    storage.removeItem(probe);
    return storage;
  } catch {
    return undefined;
  }
}

const isQuota = (error: unknown) =>
  error instanceof Error &&
  (error.name === "QuotaExceededError" ||
    error.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
    ("code" in error && (error.code === 22 || error.code === 1014)));

function write(storage: StorageLike, key: string, text: string): Stored {
  try {
    storage.setItem(key, text);
    return { ok: true, text };
  } catch (error) {
    return { ok: false, reason: isQuota(error) ? "quota" : "unavailable" };
  }
}

/** Reads one record. A record that does not read is kept as its text, with the reasons. */
export function readEntry(id: string, text: string): Entry {
  const { design, issues } = parseDesign(text, { host: true });
  return design ? { id, name: design.name, design, text } : { id, broken: issues, text };
}

/** Every stored design, by name; the ones that do not read last. */
export function listDesigns(storage: StorageLike): Entry[] {
  const entries: Entry[] = [];
  for (let index = 0; index < storage.length; index++) {
    const id = idOfKey(storage.key(index));
    const text = id === undefined ? null : storage.getItem(recordKey(id));
    if (id !== undefined && text !== null) entries.push(readEntry(id, text));
  }
  return entries.sort((a, b) =>
    a.name === undefined || b.name === undefined
      ? Number(a.name === undefined) - Number(b.name === undefined) || a.id.localeCompare(b.id)
      : a.name.localeCompare(b.name) || a.id.localeCompare(b.id),
  );
}

export function saveDesign(storage: StorageLike, id: string, design: Design): Stored {
  return write(storage, recordKey(id), designJson(design));
}
/** Puts a record back as it was, byte for byte (undoing a deletion). */
export function restoreRecord(storage: StorageLike, id: string, text: string): Stored {
  return write(storage, recordKey(id), text);
}
export function removeDesign(storage: StorageLike, id: string): boolean {
  try {
    storage.removeItem(recordKey(id));
    return true;
  } catch {
    return false;
  }
}

export function setOpen(storage: StorageLike, id: string): void {
  write(storage, OPEN_KEY, id);
}

/**
 * What to open on load: the design open last if it still reads, else the first that reads. A
 * record that does not read is reported, never opened and never deleted.
 */
export function restore(storage: StorageLike): {
  entry?: Extract<Entry, { design: Design }>;
  broken: Extract<Entry, { broken: readonly Issue[] }>[];
} {
  const entries = listDesigns(storage);
  const readable = entries.filter((entry) => entry.name !== undefined);
  const broken = entries.filter((entry) => entry.name === undefined);
  let last: string | null = null;
  try {
    last = storage.getItem(OPEN_KEY);
  } catch {
    last = null;
  }
  const entry = readable.find((item) => item.id === last) ?? readable[0];
  return { ...(entry ? { entry } : {}), broken };
}

/** A new id none of `taken` has. `random` gives a few characters, so two tabs do not collide. */
export function freshId(taken: ReadonlySet<string>, random: () => string): string {
  for (;;) {
    const id = `d-${random()}`;
    if (!taken.has(id)) return id;
  }
}

/**
 * Stores `design` as a new record and marks it the one to open, so the Composer opens it on its next
 * load (the playground's "Open in Composer"). No record already stored is touched.
 */
export function adoptDesign(
  storage: StorageLike,
  design: Design,
  random: () => string,
): { ok: true; id: string } | { ok: false; reason: StoreFailure } {
  const id = freshId(new Set(listDesigns(storage).map((entry) => entry.id)), random);
  const result = saveDesign(storage, id, design);
  if (!result.ok) return result;
  setOpen(storage, id);
  return { ok: true, id };
}

/** Same name, theme and document: the same design, whatever its text. */
export function sameDesign(a: Design, b: Design): boolean {
  return (
    a.name === b.name &&
    JSON.stringify(a.theme ?? null) === JSON.stringify(b.theme ?? null) &&
    revisionOf(a.document) === revisionOf(b.document)
  );
}

/**
 * Another tab wrote the record of the open design (a `storage` event's new value). `saved` is what
 * this tab last wrote or read for it. Nothing to do when the record is what this tab wrote or holds;
 * otherwise the person chooses: the record was changed, removed, or no longer reads.
 */
export function outsideChange(
  newValue: string | null,
  saved: Design | undefined,
  current: Design,
):
  | { kind: "same" }
  | { kind: "removed" }
  | { kind: "unreadable" }
  | { kind: "changed"; design: Design } {
  if (newValue === null) return { kind: "removed" };
  const { design } = parseDesign(newValue, { host: true });
  if (!design) return { kind: "unreadable" };
  if (sameDesign(design, current) || (saved && sameDesign(design, saved))) return { kind: "same" };
  return { kind: "changed", design };
}
