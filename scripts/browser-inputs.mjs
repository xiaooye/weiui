// Prints one hash over every tracked file a browser job can read, at HEAD or the given revision.
// Two revisions with the same hash differ only in Markdown or the docs site, which the browser
// fixtures never load, so they share one browser result. A path not excluded below always counts.
//
//   node scripts/browser-inputs.mjs [revision]
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

const excluded = [
  /^apps\/docs\//,
  /^[^/]+\.md$/,
  /^(?:docs|\.changeset|\.github)\/.*\.md$/,
  /^packages\/[^/]+\/README\.md$/,
];

const revision = process.argv[2] ?? "HEAD";
const tree = execFileSync("git", ["ls-tree", "-r", "-z", revision], {
  encoding: "utf8",
  maxBuffer: 32 * 1024 * 1024,
});
// Each entry is "<mode> <type> <object>\t<path>".
const inputs = tree
  .split("\0")
  .filter((entry) => entry && !excluded.some((path) => path.test(entry.split("\t")[1])));
if (!inputs.length) throw new Error("No tracked browser inputs");
console.log(createHash("sha256").update(inputs.join("\0")).digest("hex"));
