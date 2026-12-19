import { randomBytes } from "node:crypto";
import { closeSync, fsyncSync, openSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

/*
 * A design file is written whole or not at all: the text goes to a file of its own beside the
 * target, is flushed to the disk, and then takes the target's place in one rename. A reader (the
 * Composer's folder sync reads the file all the time) sees the old text or the new, never half; a
 * process killed midway leaves the target as it was.
 */

/** How long a rename the platform refuses for a moment (Windows: the target open elsewhere) is tried. */
export const RENAME_RETRY_MS = 1000;
/** The first wait between tries; each next one is twice as long, within `RENAME_RETRY_MS`. */
export const RENAME_RETRY_STEP_MS = 25;
/** The errors a rename is tried again for: another process holds the target for a moment. */
const PASSING = new Set(["EPERM", "EBUSY", "EACCES"]);

/** What the file system is asked to do: Node's own, or a test's stand-in. */
export interface WriteSystem {
  rename: (from: string, to: string) => void;
}
const NODE: WriteSystem = { rename: renameSync };

export type Written = { ok: true } | { ok: false; code: string; message: string };

const codeOf = (error: unknown) => (error as NodeJS.ErrnoException | undefined)?.code ?? "UNKNOWN";
const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error));
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** The temporary file beside `path`: hidden, and named for this process and a random part. */
export const tempPathOf = (path: string) =>
  join(dirname(path), `.${basename(path)}.${process.pid}.${randomBytes(6).toString("hex")}.tmp`);

/**
 * Writes `text` to `path` in one step: a temporary file beside it, flushed, then renamed over it.
 * A rename refused for a moment is tried again for up to `RENAME_RETRY_MS`. On any failure the
 * temporary file is removed and the target is left as it was. Never throws.
 */
export async function writeAtomic(
  path: string,
  text: string,
  system: WriteSystem = NODE,
): Promise<Written> {
  const temp = tempPathOf(path);
  let made = false;
  try {
    const handle = openSync(temp, "wx");
    made = true;
    try {
      writeFileSync(handle, text, "utf8");
      fsyncSync(handle);
    } finally {
      closeSync(handle);
    }
    const start = Date.now();
    for (let step = RENAME_RETRY_STEP_MS; ; step *= 2) {
      try {
        system.rename(temp, path);
        return { ok: true };
      } catch (error) {
        const left = RENAME_RETRY_MS - (Date.now() - start);
        if (!PASSING.has(codeOf(error)) || left <= 0) throw error;
        await wait(Math.min(step, left));
      }
    }
  } catch (error) {
    if (made)
      try {
        rmSync(temp, { force: true });
      } catch {
        // Nothing more can be done for it; the target is untouched either way.
      }
    return { ok: false, code: codeOf(error), message: messageOf(error) };
  }
}
