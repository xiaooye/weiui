"use client";

import { type Design, type Issue, revisionOf } from "@weiui/composer-engine";
import { Button } from "@weiui/react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ComposerMessages } from "../../../i18n/composer";
import { format } from "../../../i18n/format";
import type { Diagnosed } from "./diagnostics-model";
import {
  type DirectoryPicker,
  failureOf,
  isActive,
  leavesDesign,
  openingOf,
  POLL_MS,
  readingOf,
  type Stamp,
  type StopReason,
  type SyncDirectory,
  type Synced,
  type SyncFile,
  type SyncStatus,
  sameStamp,
  stoppedStatus,
  writingOf,
} from "./folder-sync";
import { fileNameOf } from "./model";

/*
 * Folder sync in the browser: the decisions are folder-sync.ts's; this reads and writes the file
 * through the directory handle it is given, one operation at a time, and looks at the file about
 * once a second while the page is visible. It lasts as long as the tab: nothing of it is stored,
 * since the browser asks the person again for a folder after a reload.
 */

export type SyncWords = ComposerMessages["files"]["sync"];

/** The page's folder picker, where the browser has one (Chromium); read after the first render. */
export function pickerOf(
  scope: Window & { showDirectoryPicker?: DirectoryPicker },
): DirectoryPicker | undefined {
  if (typeof scope.showDirectoryPicker !== "function") return undefined;
  // Looked up as it is called, as the page has it then.
  return async (options) => {
    const pick = scope.showDirectoryPicker;
    if (typeof pick !== "function") throw new DOMException("No folder picker", "NotSupportedError");
    return pick.call(scope, options);
  };
}

/**
 * Why the file could not be used, once it has been written or read: not found then means it was
 * deleted (or its folder with it, which a handle cannot tell apart).
 */
const lost = (error: unknown): StopReason => {
  const why = failureOf(error);
  return why === "missing" ? "removed" : why;
};

const stampOf = (file: SyncFile): Stamp => ({
  lastModified: file.lastModified,
  size: file.size,
});

export interface FolderSyncOptions {
  /** The design on screen. */
  design: Design;
  /** The last diagnostics run (whatever its revision: only this revision's go into the file). */
  result: Diagnosed | undefined;
  /** The design is drawn, so it can be checked (the Design view). */
  checkable: boolean;
  words: SyncWords;
  notify: (text: string) => void;
  /** Puts `design` on screen as one step that can be undone. */
  onLoad: (design: Design) => void;
  /** The file holds another design than the one on screen: ask which to keep (`resolve`). */
  onConflict: (design: Design, file: string) => void;
  /** Shows why the file does not read; `[]` takes that away. */
  onRefused: (issues: readonly Issue[]) => void;
}

export interface FolderSync {
  status: SyncStatus;
  /** Syncs the open design with its file in `directory`. */
  start: (directory: SyncDirectory) => Promise<void>;
  /** Ends syncing and says why (`quiet`: the caller says it); the words, when it was on. */
  stop: (reason: StopReason, quiet?: boolean) => string | undefined;
  /** The answer to `onConflict`: the file's design, or the one on screen written over it. */
  resolve: (choice: "theirs" | "mine") => void;
}

export function useFolderSync(options: FolderSyncOptions): FolderSync {
  const [status, setStatusState] = useState<SyncStatus>({ kind: "off" });
  const current = useRef<SyncStatus>(status);
  const setStatus = useCallback((next: SyncStatus) => {
    current.current = next;
    setStatusState(next);
  }, []);
  const latest = useRef(options);
  latest.current = options;
  const { design, result, checkable } = options;
  /** What the next write is of: set as they change, by the effect that asks for it. */
  const inputs = useRef({ design, result, checkable });
  const session = useRef<{ directory: SyncDirectory; file: string } | undefined>(undefined);
  const synced = useRef<Synced | undefined>(undefined);
  const known = useRef<Stamp | undefined>(undefined);
  const disputed = useRef<{ design: Design; text: string } | undefined>(undefined);
  const busy = useRef(false);
  const again = useRef(false);
  const recheck = useRef(false);
  const waiting = useRef<ReturnType<typeof setTimeout>>(undefined);
  const revision = revisionOf(design.document);
  const seen = useRef({ revision, at: Date.now() });
  if (seen.current.revision !== revision) seen.current = { revision, at: Date.now() };

  const stop = useCallback(
    (reason: StopReason, quiet = false) => {
      const open = session.current;
      if (!open) {
        // What it said of the design left (stopped, refused) does not stay on the next one.
        if (leavesDesign(reason) && current.current.kind !== "off") setStatus({ kind: "off" });
        return undefined;
      }
      session.current = undefined;
      synced.current = undefined;
      known.current = undefined;
      disputed.current = undefined;
      clearTimeout(waiting.current);
      setStatus(stoppedStatus(open.file, reason));
      const { words, notify } = latest.current;
      const note = format(words.stoppedNote, { file: open.file, reason: words.reasons[reason] });
      if (!quiet) notify(note);
      return note;
    },
    [setStatus],
  );

  /** One read or write at a time; a write asked for meanwhile follows it (after a look, if due). */
  const settle = useCallback(() => {
    busy.current = false;
    if (recheck.current) {
      recheck.current = false;
      void lookRef.current();
      return;
    }
    if (!again.current) return;
    again.current = false;
    void writeRef.current();
  }, []);

  const write = useCallback(async () => {
    const open = session.current;
    if (!open || current.current.kind !== "syncing") return;
    if (busy.current) {
      again.current = true;
      return;
    }
    clearTimeout(waiting.current);
    const { design, result, checkable } = inputs.current;
    const plan = writingOf({
      design,
      result,
      checkable,
      waited: Date.now() - seen.current.at,
      written: synced.current?.text,
    });
    if (plan.kind === "none") return;
    if (plan.kind === "wait") {
      waiting.current = setTimeout(() => void writeRef.current(), plan.ms);
      return;
    }
    busy.current = true;
    // Only the first write makes the file; once it is there, a file not found was deleted.
    let made = synced.current?.text !== undefined;
    try {
      const handle = await open.directory.getFileHandle(open.file, { create: !made });
      if (made) {
        // Changed since it was last read: it is read first (and loaded, or the person asked),
        // never written over unseen. The write is asked again for after it.
        const there = await handle.getFile();
        if (!sameStamp(known.current, there) && (await there.text()) !== synced.current?.text) {
          again.current = true;
          recheck.current = true;
          return;
        }
      }
      // Written whole: Chromium swaps the file in when the stream closes, so a reader never sees
      // half of it.
      const out = await handle.createWritable();
      try {
        await out.write(plan.text);
        await out.close();
        made = true;
      } catch (error) {
        await out.abort?.().catch(() => undefined);
        throw error;
      }
      if (session.current !== open) return;
      synced.current = { text: plan.text, base: design };
      const after = await handle.getFile();
      // Something else may have written in between: then the next look reads it.
      known.current = (await after.text()) === plan.text ? stampOf(after) : undefined;
    } catch (error) {
      if (session.current === open) stop(made ? lost(error) : failureOf(error));
    } finally {
      settle();
    }
  }, [settle, stop]);
  const writeRef = useRef(write);
  writeRef.current = write;

  const look = useCallback(async () => {
    const open = session.current;
    const base = synced.current;
    if (!open || !base || busy.current || current.current.kind === "conflict") return;
    busy.current = true;
    try {
      let file: SyncFile;
      try {
        file = await (await open.directory.getFileHandle(open.file)).getFile();
      } catch (error) {
        if (session.current === open) stop(lost(error));
        return;
      }
      if (sameStamp(known.current, file)) return;
      const text = await file.text();
      if (session.current !== open) return;
      known.current = stampOf(file);
      const { design, words, notify, onLoad, onConflict, onRefused } = latest.current;
      const reading = readingOf(text, synced.current ?? base, design);
      const was = current.current.kind;
      if (reading.kind === "refuse") {
        onRefused(reading.issues);
        if (was !== "unreadable") {
          setStatus({ kind: "unreadable", file: open.file });
          notify(format(words.broken, { file: open.file }));
        }
        return;
      }
      if (reading.kind === "stop") {
        stop(reading.reason);
        return;
      }
      if (was === "unreadable") onRefused([]);
      if (reading.kind === "none") {
        if (was === "unreadable") {
          setStatus({ kind: "syncing", file: open.file });
          notify(format(words.recovered, { file: open.file }));
        }
        return;
      }
      if (reading.kind === "load") {
        synced.current = { text: reading.text, base: reading.design };
        setStatus({ kind: "syncing", file: open.file });
        onLoad(reading.design);
        notify(format(words.loaded, { file: open.file }));
        return;
      }
      disputed.current = { design: reading.design, text: reading.text };
      setStatus({ kind: "conflict", file: open.file });
      onConflict(reading.design, open.file);
    } catch (error) {
      if (session.current === open) stop(lost(error));
    } finally {
      settle();
    }
  }, [settle, setStatus, stop]);
  const lookRef = useRef(look);
  lookRef.current = look;

  const start = useCallback(
    async (directory: SyncDirectory) => {
      const { design, words, notify, onRefused, onConflict } = latest.current;
      if (session.current) stop("user");
      const file = fileNameOf(design.name);
      let text: string | undefined;
      let stamp: Stamp | undefined;
      try {
        const found = await (await directory.getFileHandle(file)).getFile();
        text = await found.text();
        stamp = stampOf(found);
      } catch (error) {
        const why = failureOf(error);
        if (why !== "missing") {
          setStatus({ kind: "stopped", file, reason: why });
          notify(format(words.stoppedNote, { file, reason: words.reasons[why] }));
          return;
        }
      }
      const opening = openingOf(text, latest.current.design);
      if (opening.kind === "refuse") {
        setStatus({ kind: "refused", file });
        onRefused(opening.issues);
        notify(format(words.refusedStart, { file }));
        return;
      }
      session.current = { directory, file };
      known.current = stamp;
      synced.current = {
        text: opening.kind === "write" ? undefined : opening.text,
        base: latest.current.design,
      };
      const where = { file, folder: directory.name };
      if (opening.kind === "conflict") {
        disputed.current = { design: opening.design, text: opening.text };
        setStatus({ kind: "conflict", file });
        notify(format(words.started, where));
        onConflict(opening.design, file);
        return;
      }
      setStatus({ kind: "syncing", file });
      notify(format(words.started, where));
    },
    [setStatus, stop],
  );

  const resolve = useCallback(
    (choice: "theirs" | "mine") => {
      const open = session.current;
      const dispute = disputed.current;
      disputed.current = undefined;
      if (!open || !dispute) return;
      const { design, onLoad } = latest.current;
      if (choice === "theirs") {
        synced.current = { text: dispute.text, base: dispute.design };
        onLoad(dispute.design);
      } else synced.current = { text: dispute.text, base: design };
      setStatus({ kind: "syncing", file: open.file });
    },
    [setStatus],
  );

  // Written after each change (and once more when its diagnostics come).
  useEffect(() => {
    inputs.current = { design, result, checkable };
    if (status.kind === "syncing") void writeRef.current();
  }, [status, design, result, checkable]);

  // Looked at about once a second while the page is visible, and at once when it is again.
  const active = isActive(status);
  useEffect(() => {
    if (!active) return;
    const visible = () => document.visibilityState === "visible";
    const interval = setInterval(() => {
      if (visible()) void look();
    }, POLL_MS);
    const shown = () => {
      if (visible()) void look();
    };
    document.addEventListener("visibilitychange", shown);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", shown);
    };
  }, [active, look]);

  // Leaving the page ends it, without a word.
  useEffect(
    () => () => {
      session.current = undefined;
      clearTimeout(waiting.current);
    },
    [],
  );

  return { status, start, stop, resolve };
}

/** The status line of folder sync; nothing while it was never on. */
export function syncText(status: SyncStatus, words: SyncWords): string | undefined {
  switch (status.kind) {
    case "off":
      return undefined;
    case "syncing":
      return format(words.syncing, { file: status.file });
    case "unreadable":
      return format(words.unreadable, { file: status.file });
    case "conflict":
      return format(words.conflict, { file: status.file });
    case "refused":
      return format(words.refused, { file: status.file });
    case "stopped":
      return format(words.stopped, { file: status.file, reason: words.reasons[status.reason] });
  }
}

/**
 * The save slot with folder sync in it: the save state and the sync state each on one line, cut
 * short with an ellipsis rather than wrapped (the full text is the element's own, and its title),
 * so the slot keeps its height and nothing below it moves; Stop syncing beside them while it is on.
 */
export function SaveSlot({
  state,
  saveText,
  sync,
  words,
  onStop,
}: {
  state: string;
  saveText: string;
  sync: SyncStatus;
  words: SyncWords;
  onStop: () => void;
}) {
  const line = syncText(sync, words);
  if (line === undefined)
    return (
      <span className="wc-save" data-state={state}>
        {saveText}
      </span>
    );
  return (
    <span
      className="wc-save"
      data-state={state}
      data-sync={sync.kind}
      data-reason={sync.kind === "stopped" ? sync.reason : undefined}
    >
      <span className="wc-save-lines">
        <span className="wc-save-line" title={saveText}>
          {saveText}
        </span>
        <span className="wc-save-line wc-sync-line" title={line}>
          {line}
        </span>
      </span>
      {isActive(sync) && (
        <Button variant="ghost" className="wc-sync-stop" onClick={onStop}>
          {words.stop}
        </Button>
      )}
    </span>
  );
}
