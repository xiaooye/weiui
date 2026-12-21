#!/usr/bin/env node
// Optional, read-only pre-commit feedback. The formal gate remains check:changed.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { GLOBAL, loadContext, planChecks, ROOT } from "./lib/checks.mjs";

const require = createRequire(import.meta.url);
const MAX_BUFFER = 64 * 1024 * 1024;

function git(...args) {
  const result = spawnSync("git", args, {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: MAX_BUFFER,
    env: { ...process.env, GIT_OPTIONAL_LOCKS: "0" },
  });
  if (result.error || result.status !== 0)
    throw new Error(result.error?.message ?? result.stderr.trim());
  return result.stdout.split("\0").filter(Boolean);
}

// Split moves into delete/add pairs: both the original and destination paths affect the plan.
function stagedEntries() {
  const records = git(
    "diff",
    "--cached",
    "--no-renames",
    "--no-ext-diff",
    "--raw",
    "--no-abbrev",
    "-z",
  );
  const entries = [];
  for (let i = 0; i < records.length; i += 2) {
    const [, mode, , oid, status] = records[i].slice(1).split(" ");
    const path = records[i + 1];
    if (!path || status === "U") throw new Error("Resolve index conflicts before the quick check.");
    entries.push({ path, mode, oid });
  }
  return entries;
}

const regular = (entry) => entry.mode === "100644" || entry.mode === "100755";

function matchesIndex(entry) {
  const fullPath = join(ROOT, entry.path);
  const stat = lstatSync(fullPath, { throwIfNoEntry: false });
  if (!stat?.isFile()) return false;
  const bytes = readFileSync(fullPath);
  const hash = createHash(entry.oid.length === 64 ? "sha256" : "sha1");
  return hash.update(`blob ${bytes.length}\0`).update(bytes).digest("hex") === entry.oid;
}

const localConfig = (path) =>
  GLOBAL.includes(path) ||
  /(?:^|\/)(?:biome\.jsonc?|\.editorconfig|\.gitignore|\.ignore|package\.json|tsconfig[^/]*\.json)$/.test(
    path,
  );

function summarize(entries) {
  const plan = planChecks(
    entries.map(({ path }) => path),
    loadContext(),
  );
  if (plan.global.length || plan.everything) {
    console.warn(`Expanded scope: ${plan.global.join(", ") || "all affected checks"}`);
  }
  const steps = plan.steps.filter((step) => step.run);
  for (const step of steps) {
    console.log(
      `  ${step.name}${step.turbo ? ` (${step.whole ? "all" : step.packages.length} packages)` : ""}`,
    );
  }
  if (plan.browserRelevant) console.log("  browser (affected scope; formal gate only)");
}

function run() {
  const args = process.argv.slice(2);
  if (args.includes("--help")) {
    console.log("node scripts/check-staged.mjs [--plan]");
    return 0;
  }
  if (args.some((arg) => arg !== "--plan")) throw new Error("Unknown option; use --help.");

  const entries = stagedEntries();
  if (!entries.length) {
    console.log("No staged changes.");
    return 0;
  }

  const paths = new Set(entries.map(({ path }) => path));
  const unstaged = git("diff", "--no-renames", "--no-ext-diff", "--name-only", "-z");
  const untracked = git("ls-files", "--others", "--exclude-standard", "-z");
  const mixed = unstaged.filter((path) => paths.has(path));
  const localConfigs = [...unstaged, ...untracked].filter(localConfig);

  console.log(`Staged scope: ${entries.length} path(s); formal affected checks (advisory):`);
  if (mixed.length)
    console.warn(`Partial staging: ${mixed.map((path) => JSON.stringify(path)).join(", ")}`);
  if (localConfigs.length)
    console.warn(
      `Local config differs from index: ${localConfigs.map((path) => JSON.stringify(path)).join(", ")}`,
    );
  summarize(entries);

  if (args.includes("--plan")) return 0;
  if (mixed.length || localConfigs.length)
    throw new Error(
      "Quick check requires matching staged files and local configuration. Use --plan or opt out; the formal gate still applies.",
    );

  const files = entries.filter(regular);
  const skipped = entries.length - files.length;
  if (skipped) console.log(`Scope only: ${skipped} deleted or non-regular index path(s).`);
  const mismatched = files.filter((entry) => !matchesIndex(entry));
  if (mismatched.length)
    throw new Error(
      `Checkout bytes differ from staged blobs: ${mismatched.map(({ path }) => JSON.stringify(path)).join(", ")}`,
    );
  if (!files.length) return 0;

  // One direct process per bounded batch, without shell interpolation or any write/fix flag.
  // Explicit paths avoid inspecting unstaged files; exact byte checks above guard checkout filters.
  const biome = require.resolve("@biomejs/biome/bin/biome");
  const options = [
    "check",
    "--error-on-warnings",
    "--no-errors-on-unmatched",
    "--files-ignore-unknown=true",
  ];
  let batch = [];
  let length = 0;
  const check = () => {
    const result = spawnSync(process.execPath, [biome, ...options, ...batch], {
      cwd: ROOT,
      stdio: "inherit",
      env: { ...process.env, GIT_OPTIONAL_LOCKS: "0" },
    });
    if (result.error) throw result.error;
    return result.status ?? 1;
  };
  for (const { path } of files) {
    const arg = `./${path}`;
    if (batch.length && length + arg.length > 16_000) {
      if (check() !== 0) return 1;
      batch = [];
      length = 0;
    }
    batch.push(arg);
    length += arg.length + 3;
  }
  if (check() !== 0) return 1;

  // An editor or staging operation must not replace the verified bytes during the check.
  if (
    JSON.stringify(stagedEntries()) !== JSON.stringify(entries) ||
    files.some((entry) => !matchesIndex(entry))
  )
    throw new Error("The index or checkout changed during the quick check; rerun it.");
  console.log("Staged Biome check passed. Run pnpm check:changed --bail for formal verification.");
  return 0;
}

try {
  process.exitCode = run();
} catch (error) {
  console.error(`check-staged: ${error.message}`);
  process.exitCode = 1;
}
