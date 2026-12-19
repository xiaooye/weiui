// The files a change touches, as repository paths with forward slashes: what `git` says has
// changed since a base, plus what the working tree holds uncommitted and untracked. Git is only
// read. Shared by `scripts/browser-affected.mjs` and `scripts/check-changed.mjs`, so both answer
// "what did I change" the same way.
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** `git <args>` in the repository root; its stdout, or an error naming the command. */
export const git = (...args) => {
  const result = spawnSync("git", args, {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
  });
  if (result.status !== 0) throw new Error(`git ${args.join(" ")}: ${result.stderr.trim()}`);
  return result.stdout;
};

/** Committed since the base's merge base, staged, unstaged and untracked. */
export function changedFiles(base = "HEAD") {
  const lines = (text) => text.split("\0").filter(Boolean);
  let committed;
  try {
    committed = lines(git("diff", "--no-renames", "--name-only", "-z", `${base}...`));
  } catch {
    // A shallow checkout cannot prove a narrow scope. The lock planner records why.
    committed = ["pnpm-lock.yaml"];
  }
  return [
    ...new Set([
      ...committed,
      ...lines(git("diff", "--no-renames", "--name-only", "-z", "HEAD")),
      ...lines(git("ls-files", "-z", "--others", "--exclude-standard")),
    ]),
  ].sort();
}

/** `--files a,b` as repository paths: forward slashes, no leading `./`. */
export const fileList = (text) =>
  text
    .split(",")
    .map((file) => file.trim().replaceAll("\\", "/").replace(/^\.\//, ""))
    .filter(Boolean);
