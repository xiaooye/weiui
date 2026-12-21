// Fingerprint tracked inputs before dependency installation. New paths invalidate
// the cache by default. Never use this key to skip package or docs checks.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const hash = createHash("sha256");
const entries = execFileSync("git", ["ls-files", "--stage", "-z"], {
  encoding: "utf8",
  maxBuffer: 32 * 1024 * 1024,
});
let files = 0;
for (const entry of entries.split("\0")) {
  if (!entry) continue;
  const match = /^(\d+) ([a-f0-9]+) 0\t([^\0]+)$/.exec(entry);
  if (!match) throw new Error("Unrecognized Git index entry");
  const [, mode, object, path] = match;
  if (mode === "100644") {
    if (/^(LICENSE|README\.md|CONTRIBUTING\.md|ROADMAP\.md|SUBAGENT-PLAN\.md)$/.test(path))
      continue;
    if (/^(docs\/.*\.md|packages\/[^/]+\/README\.md)$/.test(path)) continue;
    // The browser fixtures load packages directly, independently of the docs site.
    if (path.startsWith("apps/docs/src/") || path.startsWith("apps/docs/scripts/")) continue;
  }
  let identity = object;
  if (mode === "100644" && /^packages\/[^/]+\/package\.json$/.test(path)) {
    const manifest = JSON.parse(readFileSync(path, "utf8"));
    delete manifest.license;
    identity = JSON.stringify(manifest);
  }
  hash.update(JSON.stringify([mode, path, identity])).update("\0");
  files++;
}
if (!files) throw new Error("No tracked browser inputs");
console.log(hash.digest("hex"));
