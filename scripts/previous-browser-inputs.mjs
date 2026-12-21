// Firefox requires identical Firefox setup as well as common browser inputs.
// Never execute code from an old ref.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { parse, parseAllDocuments } from "yaml";

const workflow = ".github/workflows/ci.yml";
const mergedBase = process.argv[2] === "--merged-base";
const firefox = mergedBase || process.argv[2] === "--firefox";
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
  // The browser job builds CSS and tokens only. None of the downstream
  // documentation, CLI or MCP tasks contributes to the fixture server.
  for (const unit of ["mcp", "cli", "docs"]) {
    for (const task of ["build", "typecheck", "test"])
      delete config.tasks[`@weiui/${unit}#${task}`];
  }
  return config;
}

// Only the docs generator consumes this workspace link. Compare the entire
// remaining lockfile, including all external versions, integrity and peer sets.
function withoutDocsMcp(path, source) {
  if (path === "apps/docs/package.json") {
    const manifest = JSON.parse(source);
    if (manifest.devDependencies?.["@weiui/mcp"] === "workspace:*")
      delete manifest.devDependencies["@weiui/mcp"];
    return manifest;
  }
  const documents = parseAllDocuments(source).map((doc) => {
    if (doc.errors.length) throw doc.errors[0];
    return doc.toJS({ maxAliasCount: 0 });
  });
  const deps = documents.at(-1).importers["apps/docs"].devDependencies;
  if (
    isDeepStrictEqual(deps["@weiui/mcp"], {
      specifier: "workspace:*",
      version: "link:../../packages/mcp",
    })
  )
    delete deps["@weiui/mcp"];
  return documents;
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
    // Vitest runs in verify. Playwright has a separate runner and process guard.
    "scripts/vitest-guard.mjs",
  ]);
  const docsInputs = ["apps/docs/package.json", "pnpm-lock.yaml"];
  if (mergedBase) {
    // The browser job runs the fixture server, never Next, the packaging scripts
    // or the agent tools. Keep this exception exclusive to verified merged trees.
    for (const path of [
      "apps/docs/.gitignore",
      "apps/docs/next.config.ts",
      "apps/docs/mdx-components.tsx",
      "packages/mcp/README.md",
      "packages/mcp/src/server.ts",
      "packages/cli/src/agent-kit/content.ts",
      "packages/ui/scripts/assemble.mjs",
      "scripts/refresh-public-release.mjs",
      "scripts/notify-indexnow.mjs",
    ])
      allowed.add(path);
    // The local browser fixture server never runs the Cloudflare adapter.
    allowed.add("apps/docs/open-next.config.ts");
    // A2A handlers and their discovery check only run against the docs server.
    allowed.add("apps/docs/src/app/.well-known/agent-card.json/route.ts");
    allowed.add("apps/docs/src/app/a2a/route.ts");
    allowed.add("docs/design/agent-readiness.md");
    allowed.add("scripts/check-agent-readiness.mjs");
    allowed.add(".github/workflows/deploy.yml");
    for (const path of docsInputs) allowed.add(path);
  }
  const files = git("diff", "--cached", "--no-renames", "--name-only", "-z", before)
    .split("\0")
    .filter(Boolean);
  const docsOnly = (path) =>
    mergedBase &&
    (path.startsWith("apps/docs/src/") ||
      path.startsWith("apps/docs/scripts/") ||
      /^apps\/docs\/public\/[a-f0-9]{32}\.txt$/.test(path) || // IndexNow ownership proof
      /^(?:(?:docs\/.*|\.changeset\/[^/]+|\.github\/[^/]+)|[^/]+)\.md$/.test(path));
  if (!files.length || files.some((path) => !allowed.has(path) && !docsOnly(path))) return;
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
  if (mergedBase) {
    for (const path of docsInputs) {
      if (!files.includes(path)) continue;
      const old = withoutDocsMcp(path, git("show", `${before}:${path}`));
      if (!isDeepStrictEqual(old, withoutDocsMcp(path, readFileSync(path, "utf8")))) return;
    }
    return "equivalent";
  }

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

if (mergedBase) {
  if (previousFingerprint(process.argv[3])) console.log("equivalent");
  process.exit(0);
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
