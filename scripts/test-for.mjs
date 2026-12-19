#!/usr/bin/env node
// Which Vitest files cover a source file, and why: `pnpm test:for <file…> [--json] [--run] [--all]`.
//
// `check:changed` answers "which steps and packages"; this answers "which test files in them". A
// test file covers a source file when its static imports reach it — read with the import graph of
// `scripts/browser-affected.mjs` (`buildGraph`: a named import through a re-exporting index reaches
// the file that declares the name, not the whole index; `@weiui/<pkg>[/sub]` is that package's
// source, as the test configs alias it). Two kinds are told apart:
//   - "tests": the test file imports it directly, or is about its component (a file of the
//     component's — `controllers/date-picker.ts`, `vue/src/DatePicker/…` — and a test named for it);
//   - "loads": the rest of the import closure (a fixture page that mounts every component, a form
//     test that renders a date picker), each with the chain of imports that reaches it;
//   - "evaluates": reached only through an index the test takes other names from — the module is
//     evaluated, so only an error at its top level reaches the test (what `vitest related` counts).
// A scenario file of `packages/scenarios/src/components` runs only in its components' behavior
// tests (each runtime's harness picks a component's scenarios), so it reaches those and not every
// behavior test that loads the scenario index.
//
// `--run` runs the "tests" files of each package through `scripts/vitest-guard.mjs` (`--all`: every
// file that loads it); `--json` prints the answer as JSON. The browser specs a file reaches are
// `pnpm test:browser:plan --files <file>`'s answer.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, isAbsolute, join, posix, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildGraph, norm } from "./browser-affected.mjs";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CODE = /\.(?:[cm]?[jt]sx?|svelte|vue)$/;
const TEST = /\.test\.[cm]?[jt]sx?$/;
const SCENARIO_COMPONENTS = "packages/scenarios/src/components/";

const slash = (path) => path.replaceAll("\\", "/");

/** The file's path from the repository root, given from `cwd` or absolute. */
export const repoPath = (file, cwd = process.cwd(), root = ROOT) =>
  slash(relative(root, isAbsolute(file) ? file : resolve(cwd, file)));

/** The workspace package directory a file is in (`packages/core`, `apps/docs`), or undefined. */
export const packageDirOf = (file) => /^(packages\/[^/]+|apps\/[^/]+)\//.exec(file)?.[1];

/** The components a scenario file defines (`defineScenarios("DatePicker", …)`). */
export const scenarioComponents = (text) =>
  [...text.matchAll(/defineScenarios\(\s*["']([A-Za-z0-9]+)["']/g)].map((match) => match[1]);

/** The component a file is about: a path segment named for one of `components`, the deepest. */
export function componentOfPath(file, components) {
  const byNorm = new Map(components.map((name) => [norm(name), name]));
  const segments = file.split("/");
  for (let index = segments.length - 1; index >= 0; index -= 1) {
    const found = byNorm.get(norm(segments[index].split(".")[0]));
    if (found !== undefined) return found;
  }
  return undefined;
}

/**
 * The test files that reach `target`. `graph` maps a file to the files it imports (a named import
 * to the file that declares the name); `modules`, if given, maps a file to every module it imports
 * as a whole; `tests` lists the test files (`{ file, package }`); `components` the component
 * names; `scenarioOf` maps a scenario file to the components it defines; `harnesses` are the files
 * that run the scenarios of the component a test names (each runtime's `runBehavior`): another
 * component's behavior test only evaluates a scenario file.
 * Returns `[{ file, package, kind, via }]`: `kind` is "tests", "loads", or "evaluates" (reached only
 * through an index it takes other names from: only an error at the module's top level reaches the
 * test); `via` is the chain of imports from the test file to `target`.
 */
export function coverage(
  target,
  { graph, modules, tests, components, scenarioOf = {}, harnesses = new Set() },
) {
  const testSet = new Map(tests.map((each) => [each.file, each]));
  const ownComponents = target.startsWith(SCENARIO_COMPONENTS)
    ? (scenarioOf[target] ?? [])
    : [componentOfPath(target, components)].filter(Boolean);
  const aboutComponent = (file) => ownComponents.includes(componentOfPath(file, components) ?? "");
  // The harnesses that run scenarios by component: a scenario file reaches only its components'.
  const scenarioFile = target.startsWith(SCENARIO_COMPONENTS);
  function reach(edges, prune) {
    const importers = new Map();
    for (const [file, targets] of Object.entries(edges))
      for (const each of targets) importers.set(each, [...(importers.get(each) ?? []), file]);
    const next = new Map([[target, undefined]]);
    const queue = [target];
    for (let index = 0; index < queue.length; index += 1) {
      const file = queue[index];
      for (const importer of importers.get(file) ?? []) {
        if (next.has(importer)) continue;
        if (
          prune &&
          scenarioFile &&
          harnesses.has(file) &&
          testSet.has(importer) &&
          !aboutComponent(importer)
        )
          continue;
        next.set(importer, file);
        queue.push(importer);
      }
    }
    const found = new Map();
    for (const [file] of next) {
      if (!testSet.has(file)) continue;
      const via = [];
      for (let at = file; at !== undefined; at = next.get(at)) via.push(at);
      found.set(file, via);
    }
    return found;
  }
  const found = [];
  for (const [file, via] of reach(graph, true))
    found.push({
      file,
      package: testSet.get(file).package,
      kind: via.length <= 2 || aboutComponent(file) ? "tests" : "loads",
      via,
    });
  if (modules !== undefined)
    for (const [file, via] of reach(modules, false))
      if (!found.some((each) => each.file === file))
        found.push({ file, package: testSet.get(file).package, kind: "evaluates", via });
  const order = { tests: 0, loads: 1, evaluates: 2 };
  return found.sort(
    (a, b) =>
      order[a.kind] - order[b.kind] ||
      a.package.localeCompare(b.package) ||
      a.via.length - b.via.length ||
      a.file.localeCompare(b.file),
  );
}

/** `sources` with every named import and re-export made whole: the graph of module evaluation. */
export const wholeModules = (sources) =>
  Object.fromEntries(
    Object.entries(sources).map(([file, text]) => [
      file,
      text
        .replace(
          /(^|[\s;}])import\s+(?!type\s)[\w$*{},\s]*?\s*from\s*(["'][^"'\n]+["'])/g,
          "$1import $2",
        )
        .replace(
          /(^|[\s;}])export\s+(?!type\s)\{[^}]*\}\s*from\s*(["'][^"'\n]+["'])/g,
          "$1export * from $2",
        ),
    ]),
  );

// ───────────────────────────── the repository ─────────────────────────────

function walk(dir, visit) {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name.startsWith("."))
      continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, visit);
    else visit(path);
  }
}

/** The packages whose `test` runs Vitest through the guard, with the directory it is run from. */
function vitestPackages(root) {
  const found = [];
  for (const parent of ["packages", "apps"])
    for (const name of readdirSync(join(root, parent))) {
      const manifest = join(root, parent, name, "package.json");
      if (!existsSync(manifest)) continue;
      const json = JSON.parse(readFileSync(manifest, "utf8"));
      if (json.scripts?.test?.includes("vitest-guard"))
        found.push({ dir: `${parent}/${name}`, name: json.name });
    }
  return found;
}

/** Everything `coverage` reads, from the repository as it is. */
export function loadRepository(root = ROOT) {
  const sources = {};
  const packages = vitestPackages(root);
  for (const parent of ["packages", "apps"])
    for (const name of readdirSync(join(root, parent)))
      for (const sub of ["src", "scripts"])
        walk(join(root, parent, name, sub), (path) => {
          if (CODE.test(path)) sources[slash(relative(root, path))] = readFileSync(path, "utf8");
        });
  const { imports } = buildGraph(sources);
  const modules = buildGraph(wholeModules(sources)).imports;
  const tests = [];
  for (const file of Object.keys(sources)) {
    if (!TEST.test(file)) continue;
    const dir = packageDirOf(file);
    const owner = packages.find((each) => each.dir === dir);
    if (owner === undefined) continue;
    // Core's `test` runs `src/__tests__` only.
    if (dir === "packages/core" && !file.startsWith("packages/core/src/__tests__/")) continue;
    tests.push({ file, package: owner.name, dir });
  }
  const spec = readFileSync(join(root, "packages/core/src/spec/spec.generated.ts"), "utf8");
  const components = [...spec.matchAll(/^ {4}name: "([A-Za-z0-9]+)",$/gm)].map((match) => match[1]);
  const scenarioOf = {};
  for (const file of Object.keys(sources))
    if (file.startsWith(SCENARIO_COMPONENTS)) scenarioOf[file] = scenarioComponents(sources[file]);
  // A runtime's harness: picks the scenarios of the component its test names.
  const harnesses = new Set(
    Object.keys(sources).filter(
      (file) =>
        !TEST.test(file) &&
        !file.startsWith("packages/scenarios/") &&
        /\bscenarioCases\(/.test(sources[file]),
    ),
  );
  return { graph: imports, modules, tests, components, scenarioOf, harnesses, sources, packages };
}

// ───────────────────────────── the command ─────────────────────────────

function main(argv) {
  const flags = new Set(argv.filter((arg) => arg.startsWith("--")));
  const files = argv.filter((arg) => !arg.startsWith("--")).flatMap((arg) => arg.split(","));
  if (files.length === 0) {
    console.error("usage: pnpm test:for <file…> [--json] [--run] [--all]");
    return 2;
  }
  // Where `pnpm test:for` was typed (pnpm runs the script from the root and says so here).
  const { env } = process;
  const cwd = env.INIT_CWD ?? process.cwd();
  const repo = loadRepository();
  const answer = files.map((given) => {
    const file = repoPath(given, cwd);
    if (!existsSync(join(ROOT, file))) return { file, error: "no such file" };
    return { file, tests: coverage(file, repo) };
  });
  if (flags.has("--json")) console.log(JSON.stringify(answer, null, 2));
  else
    for (const { file, error, tests } of answer) {
      if (error) {
        console.log(`${file}: ${error}`);
        continue;
      }
      const shown = tests.filter((each) => each.kind === "tests");
      const loads = tests.filter((each) => each.kind === "loads").length;
      const evaluates = tests.length - shown.length - loads;
      console.log(
        `${file}: ${shown.length} test files test it, ${loads} more load it, ${evaluates} only evaluate it`,
      );
      for (const each of shown)
        console.log(`  ${each.file}${each.via.length > 2 ? `  (via ${each.via[1]})` : ""}`);
      const counts = {};
      for (const each of tests)
        if (each.kind === "loads") counts[each.package] = (counts[each.package] ?? 0) + 1;
      if (loads > 0)
        console.log(
          `  loads it: ${Object.entries(counts)
            .map(([name, count]) => `${name} ${count}`)
            .join(", ")} (--json for each, with the imports that reach it)`,
        );
    }
  if (!flags.has("--run")) return 0;
  const byDir = new Map();
  for (const { tests = [] } of answer)
    for (const each of tests)
      if (flags.has("--all") || each.kind === "tests") {
        const dir = packageDirOf(each.file);
        byDir.set(dir, new Set([...(byDir.get(dir) ?? []), posix.relative(dir, each.file)]));
      }
  let status = 0;
  for (const [dir, set] of byDir) {
    console.log(`> ${dir}: ${set.size} files`);
    const run = spawnSync(
      process.execPath,
      [join(ROOT, "scripts", "vitest-guard.mjs"), ...[...set].sort()],
      { cwd: join(ROOT, dir), stdio: "inherit" },
    );
    if (run.status !== 0) status = run.status ?? 1;
  }
  return status;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  process.exitCode = main(process.argv.slice(2));
