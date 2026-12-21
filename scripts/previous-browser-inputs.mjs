// Firefox requires identical Firefox setup as well as common browser inputs.
// Never execute code from an old ref.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { parse } from "yaml";

const workflow = ".github/workflows/ci.yml";
const firefox = process.argv[2] === "--firefox";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" });

function commonWorkflow(source) {
  const config = parse(source);
  // Lint selects the lookup key. Compare the actual runner, matrix, commands
  // and environment. Keep every step whose condition is not exclusively Firefox.
  const job = config.jobs.browser;
  config.jobs = { browser: job };
  delete job.needs;
  delete job.if;
  delete job.strategy["fail-fast"];
  if (!firefox) job.steps = job.steps.filter((step) => step.if !== "matrix.engine == 'firefox'");
  for (const step of job.steps) {
    // This option only changes what happens after a failure. Failed shards
    // never enter the cache.
    if (step.run?.startsWith("pnpm --filter @weiui/browser-tests test:browser ")) {
      step.run = step.run.replace(/ --max-failures=1$/, "");
    }
    if (step.id === "blob" && step.uses?.startsWith("actions/cache/restore@")) {
      delete step.with.key;
      delete step.with["fail-on-cache-miss"];
    }
  }
  return config;
}

function browserBuild(source) {
  const config = JSON.parse(source);
  // The fixture build targets CSS and tokens. These two downstream consumers
  // do not contribute any files to the browser pages.
  delete config.tasks["@weiui/mcp#build"];
  delete config.tasks["@weiui/cli#build"];
  return config;
}

function previousFingerprint(before) {
  if (!/^[a-f0-9]{40}$/.test(before)) return;
  // The TypeScript fixture checker runs in verify, outside the browser jobs.
  const allowed = new Set([
    workflow,
    "AGENTS.md",
    "SUBAGENT-PLAN.md",
    "RELEASING.md",
    "turbo.json",
    ".github/workflows/css-foundation.yml",
    ".github/workflows/publish.yml",
    ".github/workflows/stop-on-failure.yml",
    "scripts/previous-browser-inputs.mjs",
    "scripts/check-changed.mjs",
    "scripts/lib/checks.mjs",
    "scripts/check-runtime-fixtures.mjs",
  ]);
  const files = git("diff", "--cached", "--no-renames", "--name-only", "-z", before)
    .split("\0")
    .filter(Boolean);
  if (!files.length || files.some((path) => !allowed.has(path))) return;
  if (
    files.includes("turbo.json") &&
    !isDeepStrictEqual(
      browserBuild(git("show", `${before}:turbo.json`)),
      browserBuild(readFileSync("turbo.json", "utf8")),
    )
  )
    return;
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
  // A replay does not save another cache entry. Among equivalent revisions,
  // prefer the one with the most available shards, newest first on a tie.
  const [available, ...refs] = process.argv.slice(firefox ? 3 : 2);
  const keys = JSON.parse(available).filter(
    (key) => key.startsWith("browser-v1-") && key.includes("-firefox-") === firefox,
  );
  let origin;
  let hits = 0;
  for (const before of refs) {
    const fingerprint = previousFingerprint(before);
    if (!/^[a-f0-9]{64}$/.test(fingerprint)) break;
    const count = keys.filter((key) => key.endsWith(`-${fingerprint}`)).length;
    if (count > hits) {
      origin = fingerprint;
      hits = count;
    }
  }
  if (origin) {
    console.log(`fingerprint=${origin}`);
    console.error(
      firefox ? "Unchanged Firefox inputs" : "Unchanged Chromium and WebKit inputs",
      origin,
    );
  }
} catch {
  console.error("Could not prove equivalence. Using current inputs.");
}
