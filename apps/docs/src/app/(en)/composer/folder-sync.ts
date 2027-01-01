import {
  type Design,
  designJson,
  type Issue,
  parseDesign,
  revisionOf,
} from "@weiui/composer-engine";
import { sameDesign } from "./designs";
import { type Diagnosed, handoffValue, ofRevision } from "./diagnostics-model";

/*
 * Folder sync: the open design kept as a file in a folder the person picked (the File System Access
 * API, Chromium only), written after each change with the diagnostics of that revision, and read
 * back when something else — an agent's `edit_design` — changes it. This module decides; it touches
 * no file and no `window`. `useFolderSync` (FolderSync.tsx) does the reading and the writing.
 */

/** How often the file is looked at while the page is visible. */
export const POLL_MS = 1000;
/** How long a write waits for the diagnostics of its revision before it goes without them. */
export const DIAGNOSTICS_WAIT_MS = 1000;

/*
 * The least of the File System Access API this uses, so that a test can hand in a directory held in
 * memory and the page's own handles fit as they are.
 */
export interface SyncFile {
  readonly lastModified: number;
  readonly size: number;
  text(): Promise<string>;
}
export interface SyncWritable {
  write(data: string): Promise<void>;
  close(): Promise<void>;
  abort?(reason?: unknown): Promise<void>;
}
export interface SyncFileHandle {
  getFile(): Promise<SyncFile>;
  createWritable(): Promise<SyncWritable>;
}
export interface SyncDirectory {
  readonly name: string;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<SyncFileHandle>;
}
/** `window.showDirectoryPicker`, where the browser has it. */
export type DirectoryPicker = (options: { mode: "readwrite" }) => Promise<SyncDirectory>;

/** When a file was last written and how long it is: what is looked at, before the text is read. */
export interface Stamp {
  readonly lastModified: number;
  readonly size: number;
}
export const sameStamp = (a: Stamp | undefined, b: Stamp | undefined): boolean =>
  !!a && !!b && a.lastModified === b.lastModified && a.size === b.size;

/** What the file and the canvas last agreed on. */
export interface Synced {
  /** The file's text as this tab last wrote or read it; none before the first write. */
  readonly text: string | undefined;
  /** The design that text holds (or that was on screen when syncing began). */
  readonly base: Design;
}

/** Why syncing ended. */
export type StopReason =
  "user" | "switched" | "deleted" | "removed" | "permission" | "missing" | "full" | "other";

export type SyncStatus =
  | { readonly kind: "off" }
  | { readonly kind: "syncing"; readonly file: string }
  /** The file does not read: nothing is loaded and nothing is written until it does. */
  | { readonly kind: "unreadable"; readonly file: string }
  /** The file and the design differ, and the person is asked which to keep. */
  | { readonly kind: "conflict"; readonly file: string }
  | { readonly kind: "stopped"; readonly file: string; readonly reason: StopReason }
  /** The file there was not a design: it was left alone and syncing did not begin. */
  | { readonly kind: "refused"; readonly file: string };

/**
 * Reasons that come with another design opening (the open one switched away from, or deleted): the
 * stop is said with what opened it, and no status of it stays on the next design.
 */
export const leavesDesign = (reason: StopReason): boolean =>
  reason === "switched" || reason === "deleted";

/** The status once syncing of `file` ends for `reason`. */
export const stoppedStatus = (file: string, reason: StopReason): SyncStatus =>
  leavesDesign(reason) ? { kind: "off" } : { kind: "stopped", file, reason };

/** Syncing is on: the file is watched (and, unless it does not read or is in dispute, written). */
export const isActive = (status: SyncStatus): boolean =>
  status.kind === "syncing" || status.kind === "unreadable" || status.kind === "conflict";

/** What to do as syncing begins, given the folder's file of that name (`undefined`: there is none). */
export type Opening =
  | { readonly kind: "write" }
  | { readonly kind: "same"; readonly text: string }
  | { readonly kind: "refuse"; readonly issues: readonly Issue[] }
  | { readonly kind: "conflict"; readonly design: Design; readonly text: string };

export function openingOf(text: string | undefined, current: Design): Opening {
  if (text === undefined) return { kind: "write" };
  const { design, issues } = parseDesign(text, { host: true });
  if (!design) return { kind: "refuse", issues };
  if (sameDesign(design, current)) return { kind: "same", text };
  return { kind: "conflict", design, text };
}

/** What to do with the file as it is read again (`undefined`: it is gone). */
export type Reading =
  | { readonly kind: "none" }
  | { readonly kind: "load"; readonly design: Design; readonly text: string }
  | { readonly kind: "conflict"; readonly design: Design; readonly text: string }
  | { readonly kind: "refuse"; readonly issues: readonly Issue[] }
  | { readonly kind: "stop"; readonly reason: "removed" };

/**
 * Nothing, when the text is what this tab wrote, or holds the design on screen (its diagnostics or
 * its layout may differ, the design does not). Another design — another document, or only another
 * name or theme: loaded when nothing was changed here since the two last agreed, else the person
 * chooses. A file that does not read is refused,
 * never loaded and never written over.
 */
export function readingOf(text: string | undefined, synced: Synced, current: Design): Reading {
  if (text === undefined) return { kind: "stop", reason: "removed" };
  if (text === synced.text) return { kind: "none" };
  const { design, issues } = parseDesign(text, { host: true });
  if (!design) return { kind: "refuse", issues };
  if (sameDesign(design, current)) return { kind: "none" };
  if (!sameDesign(current, synced.base)) return { kind: "conflict", design, text };
  return { kind: "load", design, text };
}

/** What to write for `design` now. */
export type Writing =
  | { readonly kind: "none" }
  | { readonly kind: "wait"; readonly ms: number }
  | { readonly kind: "write"; readonly text: string; readonly diagnosed: boolean };

/**
 * The file for `design`: with the diagnostics of its revision when there are some (`result` is the
 * last run; one of another revision never goes with it); without them where nothing is drawn
 * (`checkable` false), or once `waited` (since this revision was first on screen) reaches
 * `DIAGNOSTICS_WAIT_MS` — when they come, it is written again with them. Nothing when the text is
 * what was written last.
 */
export function writingOf(options: {
  design: Design;
  result: Diagnosed | undefined;
  checkable: boolean;
  waited: number;
  written: string | undefined;
}): Writing {
  const { design, result, checkable, waited, written } = options;
  const revision = revisionOf(design.document);
  const own = checkable ? ofRevision(result, revision) : undefined;
  if (checkable && !own && waited < DIAGNOSTICS_WAIT_MS)
    return { kind: "wait", ms: DIAGNOSTICS_WAIT_MS - waited };
  const text = own
    ? designJson(design, handoffValue(revision, own.diagnostics))
    : designJson(design);
  return text === written ? { kind: "none" } : { kind: "write", text, diagnosed: !!own };
}

/** Why a read or a write of the folder failed, from the error the browser threw. */
export function failureOf(
  error: unknown,
): Extract<StopReason, "permission" | "missing" | "full" | "other"> {
  const name = error instanceof Error || error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") return "permission";
  if (name === "NotFoundError" || name === "InvalidStateError") return "missing";
  if (name === "QuotaExceededError") return "full";
  return "other";
}

/** The person closed the folder picker: nothing changes. */
export const isCancel = (error: unknown): boolean =>
  (error instanceof Error || error instanceof DOMException) && error.name === "AbortError";
