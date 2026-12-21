// For a Firefox-only runner fix, the other engines can still address the
// previous PR's exact cache entries. Never load or execute code from that ref.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { parse } from "yaml";

const workflow = ".github/workflows/ci.yml";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" });

function commonWorkflow(source) {
  const config = parse(source);
  // Lint selects the lookup key. Compare the actual runner, matrix, commands
  // and environment. Keep every step whose condition is not exclusively Firefox.
  delete config.jobs.lint;
  const job = config.jobs.browser;
  job.steps = job.steps.filter((step) => step.if !== "matrix.engine == 'firefox'");
  for (const step of job.steps) {
    if (step.id === "blob" && step.uses?.startsWith("actions/cache/restore@")) {
      delete step.with.key;
    }
  }
  return config;
}

function previousFingerprint(before) {
  if (!/^[a-f0-9]{40}$/.test(before)) return;
  // The TypeScript fixture checker runs in verify, outside the browser jobs.
  const allowed = new Set([
    workflow,
    "scripts/previous-browser-inputs.mjs",
    "scripts/check-runtime-fixtures.mjs",
  ]);
  const files = git("diff", "--cached", "--no-renames", "--name-only", "-z", before)
    .split("\0")
    .filter(Boolean);
  if (!files.includes(workflow) || files.some((path) => !allowed.has(path))) return;
  const previous = commonWorkflow(git("show", `${before}:${workflow}`));
  if (!isDeepStrictEqual(previous, commonWorkflow(readFileSync(workflow, "utf8")))) return;

  // The index supplies tracked object IDs. The allowlist above guarantees the
  // fingerprint script and the manifests it reads from disk are unchanged.
  const dir = mkdtempSync(join(tmpdir(), "weiui-index-"));
  try {
    const env = { ...process.env, GIT_INDEX_FILE: join(dir, "index") };
    execFileSync("git", ["read-tree", before], { env });
    return execFileSync(process.execPath, ["scripts/browser-inputs.mjs"], {
      env,
      encoding: "utf8",
    }).trim();
  } finally {
    rmSync(join(dir, "index"), { force: true });
    rmdirSync(dir);
  }
}

try {
  const fingerprint = previousFingerprint(process.argv[2]);
  if (/^[a-f0-9]{64}$/.test(fingerprint)) {
    console.log(`fingerprint=${fingerprint}`);
    console.error("Unchanged Chromium and WebKit inputs", fingerprint);
  }
} catch {
  console.error("Could not prove equivalence. Using current inputs.");
}
