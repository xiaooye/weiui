import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

/**
 * A reusable scratch folder in the system's temporary folder, one per working tree: the name
 * carries a short hash of the repository root's absolute path. Two worktrees of this repository on
 * one machine must not share a consumer install (or an unpacked tarball): each would delete or
 * read the other's files, and a check could silently pass on the other tree's packages. The same
 * tree gets the same folder on every run, so what is installed in it can be reused. On Windows the
 * path is compared case-insensitively (`C:\x` and `c:\x` are one folder).
 */
export function scratchDir(name, root, { platform = process.platform, base = tmpdir() } = {}) {
  let path = resolve(root);
  if (platform === "win32") path = path.toLowerCase();
  const hash = createHash("sha256").update(path).digest("hex").slice(0, 8);
  return join(base, `${name}-${hash}`);
}
