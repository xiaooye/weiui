// The files a change touches, as repository paths with forward slashes: what `git` says has
// changed since a base, plus what the working tree holds uncommitted and untracked. Git is only
// read. Shared by `scripts/browser-affected.mjs` and `scripts/check-changed.mjs`, so both answer
// "what did I change" the same way.
import { spawnSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

// A package.json is normally a build input. Only treat it as attribution metadata
// when both versions exist and the single top-level license string is the sole edit.
export function licenseManifests(files, { base = "HEAD", explicit = false } = {}) {
  if (explicit) return [];
  const manifests = files.filter((file) => /^packages\/[^/]+\/package\.json$/.test(file));
  if (!manifests.length) return [];
  try {
    const ref = git("merge-base", base, "HEAD").trim();
    return manifests.filter((file) => {
      const path = join(ROOT, file);
      if (!lstatSync(path).isFile()) return false;
      const before = git("show", `${ref}:${file}`).replaceAll("\r\n", "\n");
      const after = readFileSync(path, "utf8").replaceAll("\r\n", "\n");
      const oldId = JSON.parse(before).license;
      const newId = JSON.parse(after).license;
      if (typeof oldId !== "string" || typeof newId !== "string" || oldId === newId) return false;
      const field = /"license"\s*:\s*"[^"\\]*"/g;
      return (
        before.match(field)?.length === 1 &&
        after.match(field)?.length === 1 &&
        before.replace(field, "") === after.replace(field, "")
      );
    });
  } catch {
    // Missing history, deletion or unreadable manifest: use the full dependency graph.
    return [];
  }
}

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
