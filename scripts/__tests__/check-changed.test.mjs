// The mapping of scripts/check-changed.mjs: changed files → which steps of `verify` run
// (scripts/lib/checks.mjs). Read against this repository's real workspace and turbo.json, so a
// package, a dependency or a turbo input that changes is seen here. The running is not tested.
// `node --test scripts/__tests__/check-changed.test.mjs`.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
  CHECKS,
  CROSS_READS,
  loadContext,
  matchGlob,
  planChecks,
  ROOT,
  scriptClosure,
  stepOf,
  taskInputs,
  upstreamTasks,
  verifySteps,
} from "../lib/checks.mjs";

const context = loadContext();
const plan = (...files) => planChecks(files, context);
const ran = (result) => result.steps.filter((step) => step.run).map((step) => step.name);
const notRun = (result) => result.steps.filter((step) => !step.run).map((step) => step.name);
const packagesOf = (result, name) =>
  result.steps.find((step) => step.name === name)?.packages?.map((pkg) => pkg.name) ?? [];
/** The packages the change itself rebuilds, not those built (from the cache) for a check. */
const rebuilt = (result) =>
  result.steps
    .find((step) => step.name === "build")
    .packages.filter((pkg) => !pkg.because.startsWith("needed by"))
    .map((pkg) => pkg.name);
const TARBALL = [
  "check:package",
  "check:api",
  "check:size",
  "check:treeshake",
  "check:ssr",
  "check:fixtures",
];

test("every step of `verify` has an entry in the table, in verify's order, and nothing else", () => {
  assert.deepEqual(verifySteps(context.verify), CHECKS.map(stepOf));
  for (const check of CHECKS)
    assert.ok(check.turbo || (check.why && check.why.length > 20), `${check.name}: a reason`);
});

test("every package-specific turbo input is a documented cross read, and the other way round", () => {
  const generic = (task) => new Set(context.turbo.tasks[task]?.inputs ?? []);
  const declared = {};
  for (const [key, definition] of Object.entries(context.turbo.tasks)) {
    if (!key.includes("#") || !definition.inputs) continue;
    const task = key.split("#")[1];
    const extra = definition.inputs
      .filter((input) => !generic(task).has(input) && input.startsWith("$TURBO_ROOT$/"))
      .map((input) => input.slice("$TURBO_ROOT$/".length));
    if (extra.length > 0) declared[key] = extra.sort();
  }
  const documented = Object.fromEntries(
    Object.entries(CROSS_READS).map(([key, { reads }]) => [key, [...reads].sort()]),
  );
  assert.deepEqual(declared, documented);
});

test("every Vitest package's test hashes the guard it runs through", () => {
  for (const pkg of context.packages) {
    if (!/vitest-guard/.test(pkg.scripts.test ?? "")) continue;
    const inputs =
      context.turbo.tasks[`${pkg.name}#test`]?.inputs ?? context.turbo.tasks.test.inputs;
    assert.ok(inputs.includes("$TURBO_ROOT$/scripts/vitest-guard.mjs"), pkg.name);
    assert.ok(inputs.includes("$TURBO_ROOT$/scripts/lib/vitest-progress-reporter.mjs"), pkg.name);
    assert.ok(inputs.includes("$TURBO_ROOT$/scripts/lib/vitest-agent-reporter.mjs"), pkg.name);
  }
});

test("globs: ** spans directories, * stays within one", () => {
  assert.ok(matchGlob("packages/core/src/a/b.ts", "packages/core/src/**"));
  assert.ok(matchGlob("packages/core/package.json", "packages/*/package.json"));
  assert.ok(!matchGlob("packages/core/src/package.json", "packages/*/package.json"));
  assert.ok(matchGlob("README.md", "**"));
});

test("a runtime component's source: that runtime, what depends on it, the tarball checks", () => {
  const result = plan("packages/vue/src/components/Button.ts");
  // On this branch the docs site depends on the Vue runtime (the Composer's four-runtime preview).
  assert.deepEqual(rebuilt(result), ["@weiui/docs", "@weiui/vue", "@wx-dev/ui"]);
  // check:parity reads every runtime's build: built too, from the cache when unchanged.
  assert.ok(packagesOf(result, "build").includes("@weiui/react"));
  assert.deepEqual(packagesOf(result, "typecheck"), [
    "@weiui/browser-tests",
    "@weiui/docs",
    "@weiui/vue",
  ]);
  assert.deepEqual(packagesOf(result, "test"), ["@weiui/docs", "@weiui/vue", "@wx-dev/ui"]);
  // check:agents serves the built docs site, which is rebuilt above for the same reason.
  for (const name of [
    ...TARBALL,
    "check:generated",
    "check:parity",
    "check:agents",
    "evals:test",
    "lint",
  ])
    assert.ok(ran(result).includes(name), name);
  for (const name of ["check:spec", "check:consistency", "tokens:validate"])
    assert.ok(notRun(result).includes(name), name);
  assert.equal(result.browserRelevant, true);
  assert.equal(result.everything, false);
});

test("a Core blueprint: Core and every package built on it, the spec and the generators", () => {
  const result = plan("packages/core/src/blueprint/components/button.ts");
  const built = packagesOf(result, "build");
  for (const name of [
    "@weiui/core",
    "@weiui/react",
    "@weiui/vue",
    "@weiui/svelte",
    "@weiui/elements",
    "@weiui/docs",
    "@wx-dev/ui",
  ])
    assert.ok(built.includes(name), name);
  for (const name of ["@weiui/a11y", "@weiui/tokens", "@weiui/css", "@weiui/icons"])
    assert.ok(!built.includes(name), name);
  for (const name of [
    "check:spec",
    "check:generated",
    "check:consistency",
    "check:parity",
    "check:agents",
    ...TARBALL,
  ])
    assert.ok(ran(result).includes(name), name);
  assert.ok(notRun(result).includes("tokens:validate"));
});

test("@weiui/css: what is built on the stylesheet, not Core's checks", () => {
  const result = plan("packages/css/src/elements/button.css");
  const built = rebuilt(result);
  for (const name of [
    "@weiui/css",
    "@weiui/react",
    "@weiui/vue",
    "@weiui/svelte",
    "@weiui/elements",
    "@wx-dev/ui",
  ])
    assert.ok(built.includes(name), name);
  assert.ok(!built.includes("@weiui/core"));
  for (const name of ["check:spec", "check:generated", "check:consistency", "tokens:validate"])
    assert.ok(notRun(result).includes(name), name);
  for (const name of [...TARBALL, "check:parity"]) assert.ok(ran(result).includes(name), name);
  assert.equal(result.browserRelevant, true);
});

test("a docs page: the site, the packages built from its registry, the docs e2e listed", () => {
  const result = plan("apps/docs/src/app/(en)/docs/components/button/page.mdx");
  assert.ok(packagesOf(result, "build").includes("@weiui/docs"));
  assert.ok(packagesOf(result, "build").includes("@weiui/cli"), "the CLI bundles the registry");
  assert.ok(packagesOf(result, "test").includes("@weiui/mcp"), "MCP's tests read the registry");
  assert.ok(ran(result).includes("check:agents"));
  for (const name of [
    "check:spec",
    "check:generated",
    "check:consistency",
    "check:parity",
    "tokens:validate",
  ])
    assert.ok(notRun(result).includes(name), name);
  assert.equal(result.docsE2e.planned, true);
  assert.equal(result.browserRelevant, false);
});

test("a docs file the registry does not read: the site only, not the CLI, MCP or the tarballs", () => {
  const result = plan("apps/docs/src/app/(en)/composer/Canvas.tsx");
  assert.deepEqual(packagesOf(result, "build"), ["@weiui/docs"]);
  for (const name of ["@weiui/cli", "@weiui/mcp", "@wx-dev/ui"]) {
    assert.ok(!packagesOf(result, "build").includes(name), name);
    assert.ok(!packagesOf(result, "test").includes(name), name);
  }
  for (const name of TARBALL) assert.ok(notRun(result).includes(name), name);
  assert.ok(ran(result).includes("check:agents"));
});

test("what reads public/registry depends on the task that writes it, and it reads what it declares", () => {
  const registry = "@weiui/docs#build:registry";
  for (const task of ["@weiui/cli#build", "@weiui/mcp#test", "@wx-dev/ui#build"])
    assert.ok(context.turbo.tasks[task].dependsOn.includes(registry), task);
  // Every file build-registry.ts runs is an input of the task or of a build it depends on.
  const docs = context.packages.find((pkg) => pkg.name === "@weiui/docs");
  const own = taskInputs(docs, "build:registry", context.turbo);
  const upstream = upstreamTasks(docs, "build:registry", context.turbo).map(([name, task]) =>
    taskInputs(
      context.packages.find((pkg) => pkg.name === name),
      task,
      context.turbo,
    ),
  );
  const covered = (file, { include, exclude }) =>
    include.some((glob) => matchGlob(file, glob)) && !exclude.some((glob) => matchGlob(file, glob));
  for (const file of scriptClosure(["apps/docs/scripts/build-registry.ts"]))
    assert.ok(
      [own, ...upstream].some((inputs) => covered(file, inputs)),
      file,
    );
  // The pages it reads: `src/app/(en)/docs/components/<page>/page.mdx`.
  assert.ok(covered("apps/docs/src/app/(en)/docs/components/button/page.mdx", own));
  assert.ok(!covered("apps/docs/src/app/(en)/composer/Canvas.tsx", own));
});

test("the docs app's typecheck reads .next/types, so it depends on the docs build", () => {
  const docs = context.packages.find((pkg) => pkg.name === "@weiui/docs");
  const tsconfig = JSON.parse(readFileSync(join(ROOT, "apps/docs/tsconfig.json"), "utf8"));
  assert.ok(tsconfig.include.some((glob) => glob.startsWith(".next/")));
  assert.ok(
    upstreamTasks(docs, "typecheck", context.turbo).some(
      ([name, task]) => name === "@weiui/docs" && task === "build",
    ),
  );
});

test("@wx-dev/ui's build depends on every package it declares but the docs site, whose registry it reads", () => {
  const ui = context.packages.find((pkg) => pkg.name === "@wx-dev/ui");
  const upstream = upstreamTasks(ui, "build", context.turbo).map((pair) => pair.join("#"));
  const expected = ui.deps.filter((name) => name !== "@weiui/docs").map((name) => `${name}#build`);
  assert.deepEqual(upstream.sort(), [...expected, "@weiui/docs#build:registry"].sort());
});

test("a repository script: its check, the scripts' tests, the build it reads from the cache", () => {
  const result = plan("scripts/check-size.mjs");
  assert.deepEqual(ran(result), [
    "lint",
    "check:exemptions",
    "check:boundaries",
    "build",
    "check:size",
    "test:scripts",
  ]);
  const build = result.steps.find((step) => step.name === "build");
  assert.deepEqual(
    build.packages.map((pkg) => pkg.name),
    ["@wx-dev/ui"],
  );
  assert.match(build.packages[0].because, /needed by check:size/);
  assert.equal(result.browserRelevant, false);
});

test("a shared library of the scripts reaches the checks that import it", () => {
  const result = plan("scripts/lib/assembled.mjs");
  for (const name of [...TARBALL]) assert.ok(ran(result).includes(name), name);
  assert.ok(packagesOf(result, "test").includes("@wx-dev/ui"));
});

test("the root package.json: every step, flagged as such", () => {
  const result = plan("package.json");
  assert.deepEqual(notRun(result), []);
  assert.equal(result.everything, true);
  assert.deepEqual(result.global, ["package.json"]);
  for (const name of ["build", "typecheck", "test"])
    assert.equal(result.steps.find((step) => step.name === name).whole, true, name);
});

test("only the root README: the three steps any change runs, nothing else", () => {
  const result = plan("README.md");
  assert.deepEqual(ran(result), ["lint", "check:exemptions", "check:boundaries"]);
  assert.equal(result.browserRelevant, false);
  assert.equal(result.docsE2e.planned, false);
});

test("a package README is not a turbo input of its builds and tests (MCP's tests read theirs)", () => {
  const vue = plan("packages/vue/README.md");
  assert.ok(!packagesOf(vue, "build").includes("@weiui/vue"));
  assert.ok(!packagesOf(vue, "test").includes("@weiui/vue"));
  assert.ok(packagesOf(vue, "build").includes("@weiui/docs"), "the API reference reads it");
  assert.ok(packagesOf(plan("packages/mcp/README.md"), "test").includes("@weiui/mcp"));
});

test("build output is ignored", () => {
  const result = plan("packages/core/dist/index.js");
  assert.deepEqual(result.changed, []);
  assert.deepEqual(ran(result), []);
});

test("Composer's engine: its sources reach MCP, the CLI and the docs; Elements' scripts reach the engine's build", () => {
  const engine = plan("packages/composer-engine/src/editor.ts");
  for (const task of ["build", "typecheck", "test"])
    for (const name of ["@weiui/composer-engine", "@weiui/mcp", "@weiui/cli", "@weiui/docs"])
      assert.ok(packagesOf(engine, task).includes(name), `${task} ${name}`);
  for (const name of ["check:fixtures", "check:api", "check:size", "check:agents"])
    assert.ok(ran(engine).includes(name), name);
  // scripts/catalog.ts imports Elements' markup.ts by relative path, without a dependency.
  const markup = plan("packages/elements/scripts/markup.ts");
  assert.ok(packagesOf(markup, "build").includes("@weiui/composer-engine"));
  assert.ok(packagesOf(markup, "test").includes("@weiui/composer-engine"));
  // check:fixtures exports designs with the engine's build: built for it even when nothing else reaches it.
  const fixtures = plan("fixtures/runtimes/react/main.tsx");
  assert.ok(ran(fixtures).includes("check:fixtures"));
  assert.ok(rebuilt(fixtures).length === 0);
  assert.ok(packagesOf(fixtures, "build").includes("@weiui/composer-engine"));
});
