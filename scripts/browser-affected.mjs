#!/usr/bin/env node
// Browser tests for what a change touches, and nothing else.
//
// `packages/browser-tests` is ten Playwright projects and about 14,600 tests: 52 minutes. This
// script turns a list of changed files into the (project × runtime × fixture) set that can be
// affected, as one `--grep` per project, and runs only that.
//
//   pnpm test:browser:plan     [--base <ref>] [--files a,b,c] [--project a,b] [--json]
//   pnpm test:browser:affected [same] [--port 4644] [--project-timeout <minutes>] [-- playwright args]
//
// Changed files: `git diff --name-only <base>...` (base defaults to HEAD) plus what the working
// tree holds uncommitted and untracked; or `--files`. Git is only read.
//
// NOTHING BELOW IS A HAND-WRITTEN TABLE. What the rules need is read from the repository on
// every run (`loadModel`):
//   - the tests, their titles and each project's spec files: `playwright test --list`;
//   - the runtimes and each one's page entry: `packages/browser-tests/pages/<runtime>.html`;
//   - the scenarios, which component each belongs to, the fixtures each mounts: `@weiui/scenarios`;
//   - the blueprints, their parts, the parts they `use`, their CSS classes: Core's `blueprintFiles`;
//   - which components a fixture is built of: the tags of Vue's fixture templates (the fixture
//     contracts are the same in every runtime);
//   - the import graph of `packages/*/src`, name by name through re-exporting modules, so that
//     `import { x } from "@weiui/core"` depends on the file that declares `x`, not on all of Core;
//   - the component directories of each runtime: a directory most of whose entries are named
//     after blueprints (`packages/vue/src`, `packages/react/src/components`, …).
//
// A test title is `<project> <spec file> <runtime> <Component>/<scenario id>` (scenarios) or
// `<project> <spec file> <runtime> <fixture>` (audits): what Playwright matches `--grep` on.
// A component's pages are every fixture built with one of its parts — `calendar-range` and
// `date-picker-in-dialog` both belong to Calendar, the second because DatePicker uses it.
//
// THE RULES, in the order they are tried. What is selected runs in every project, all ten: a
// controller decides ARIA attributes, data states and focus, and a scenario decides the states an
// audit walks through, so the audit-only projects see a behavior change as much as a style change.
// (A project without the scenarios spec runs the audits of the selection only.)
//
//  1. Resolve lock changes to the affected fixture packages first. Unknown and global
//     resolutions keep the full-suite sentinel. Ignore documentation and build output.
//  2. `packages/css/src/elements/<x>.css` → the blueprints that use a class the file styles, and
//     every runtime component that names one; every runtime, every project. Any other file of
//     `@weiui/css` (base, reset, utilities, a11y, the build) and all of `@weiui/tokens` →
//     everything: they style every page. `src/requires.generated.json`, which only the on-demand
//     bundle tool reads → nothing.
//  3. `packages/browser-tests`: `known/findings.json` → the audits whose entries differ from the
//     base, in their own project; `tests/<x>.spec.ts` → that spec, in the projects that run it;
//     `pages/<runtime>.html` → that runtime; `src/**` → rule 7; anything else (the config, the
//     harness, `known/failures.ts`) → everything.
//  4. `packages/scenarios/src/components/<x>.ts` → the components whose scenarios the file
//     exports, every runtime, every project (the audits walk the scenarios, so a scenario
//     changes what every audit project sees).
//  5. `packages/core/src/blueprint/components/<x>.ts` → that blueprint and every blueprint that
//     uses its parts, every runtime, every project. A shared blueprint file → the blueprints that
//     import it. The blueprint format itself → everything.
//  6. A file a page does not load (a unit test, the spec, the registry, a runtime's SSR entry)
//     → nothing runs: the pages are built from source, so what no page imports cannot change one.
//  7. Any other source file of `packages/*/src`, per runtime whose page loads it:
//       - a file of a component directory → that component, and the components that import it;
//       - a shared file reached only through components (a controller, `overlay.ts`, a binding
//         helper) → the components that import it, however indirectly;
//       - a shared file a fixture, the provider or the page driver loads directly → that whole
//         runtime; when that is all four, everything.
//  8. What is left under a runtime package (its generator, its package.json, a deleted file) →
//     that whole runtime. Under core, css, scenarios, browser-tests, tokens or a11y → everything.
//     The plan says why each time. Under any other package → nothing.
//
// The plan (`--json`: one line) names, per project, the grep, the number of tests Playwright
// lists for it and the argv to run; `decisions` says for each file which rule applied and why.
// Another agent can run a plan without this script: `cd packages/browser-tests` and each
// project's `argv`. Every Playwright run here, `--list` included, goes through
// `scripts/playwright-guard.mjs` (stall, time limit, no process left behind); `--project-timeout`
// is that guard's `--limit` for each project.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, posix, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { changedFiles, fileList, git, licenseManifests } from "./lib/changed-files.mjs";
import { browserInputs, dependencyImpact } from "./lib/dependency-impact.mjs";
import { watchTree } from "./lib/process-tree.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BROWSER_TESTS = "packages/browser-tests";
/** Packages whose unrecognised paths run everything (a runtime's own: that runtime). */
const WATCHED = ["core", "css", "scenarios", "browser-tests", "tokens", "a11y"];
/** Directories that hold what a build or a run writes. */
const OUTPUT =
  /(?:^|\/)(?:dist|node_modules|playwright-report|test-results|screenshots|\.findings|\.turbo)(?:\/|$)/;
const CODE = /\.(?:[cm]?[jt]sx?|svelte|vue)$/;
/** The full run, in minutes: what an estimate is a share of. */
const FULL_MINUTES = 52;

// ───────────────────────────── small pure helpers ─────────────────────────────

/** A component's name however it is written: `InputOTP`, `input-otp`, `wui-input-otp`. */
export const norm = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const alternation = (names) => {
  const list = [...names].sort().map(escapeRegExp);
  return list.length === 1 ? list[0] : `(?:${list.join("|")})`;
};
const stem = (path) => posix.basename(path).split(".")[0];
/** The CSS block of a class or tag: `wui-date-picker__clear` → `wui-date-picker`. */
const blockOf = (token) => token.split(/__|--/)[0].replace(/-+$/, "");
/** Every `wui-…` block a text names: a class or a tag, not a custom property or a data attribute. */
export function blocksIn(text) {
  const blocks = new Set();
  for (const [token] of text.matchAll(/(?<![\w-])wui-[a-z0-9]+(?:[-_]+[a-z0-9]+)*/g))
    blocks.add(blockOf(token));
  return blocks;
}
/** The blocks a stylesheet styles: its class and tag selectors, not its layers or its comments. */
export const blocksStyled = (css) =>
  blocksIn(css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@layer[^;{]*/g, ""));
/** The components a stylesheet styles by attribute: `[data-wui-component="tool-call"]`. */
export const componentsStyled = (css) =>
  new Set(
    [...css.matchAll(/data-wui-component[~|^$*]?=["']?([a-z0-9-]+)/g)].map((each) => each[1]),
  );

/**
 * The imports, re-exports and declared exports of a module's text. `import type` and `type` names
 * are left out: a build erases them, so they bring nothing onto a page.
 */
export function parseModule(text) {
  const imports = [];
  const declared = new Set();
  const named = (clause) =>
    clause
      .split(",")
      .map((each) => each.trim())
      .filter((each) => each !== "" && !/^type\s/.test(each))
      .map((each) => {
        const [from, to] = each.split(/\s+as\s+/);
        return { name: from.trim(), as: (to ?? from).trim() };
      });
  const statement =
    /(?:^|[\s;}])(import|export)\s+(type\s+)?([\w$*{},\s]*?)\s*from\s*["']([^"'\n]+)["']/g;
  for (const [, keyword, typeOnly, clause, spec] of text.matchAll(statement)) {
    if (typeOnly !== undefined && clause.trim() !== "") continue;
    const braces = /\{([^}]*)\}/.exec(clause);
    const outside = clause.replace(/\{[^}]*\}/, "").replace(/[,\s]/g, "");
    // A default import, a namespace or `export *`: the whole module.
    const names = braces && outside === "" ? named(braces[1]) : null;
    if (names !== null && names.length === 0 && braces[1].trim() !== "") continue;
    imports.push({ spec, names, reexport: keyword === "export" });
    if (keyword === "export" && names) for (const each of names) declared.delete(each.as);
  }
  for (const [, spec] of text.matchAll(/(?:^|[\s;}])import\s*["']([^"'\n]+)["']/g))
    imports.push({ spec, names: null, reexport: false });
  for (const [, spec] of text.matchAll(/import\(\s*["']([^"'\n]+)["']\s*\)/g))
    imports.push({ spec, names: null, reexport: false });
  const declaration =
    /export\s+(?:declare\s+)?(?:default\s+)?(?:abstract\s+)?(?:async\s+)?(?:function\*?|const|let|var|class|interface|type|enum|namespace)\s+([A-Za-z_$][\w$]*)/g;
  for (const [, name] of text.matchAll(declaration)) declared.add(name);
  for (const [, clause, from] of text.matchAll(/export\s*(?:type\s*)?\{([^}]*)\}\s*(from)?/g))
    if (from === undefined) for (const each of named(clause)) declared.add(each.as);
  return { imports, declared: [...declared] };
}

/**
 * The import graph of `sources` (path → text): `imports[file]` is the files it depends on. A named
 * import through a module that only re-exports the name depends on the file that declares it.
 */
export function buildGraph(sources) {
  const files = new Set(Object.keys(sources));
  const modules = Object.fromEntries([...files].map((file) => [file, parseModule(sources[file])]));
  const unresolved = [];
  const first = (candidates) => candidates.find((each) => files.has(each));
  function resolve(from, spec) {
    if (spec.startsWith(".")) {
      const base = posix.join(posix.dirname(from), spec);
      const bare = base.replace(/\.[cm]?jsx?$/, "");
      return first([
        base,
        ...[".ts", ".tsx", ".svelte", ".svelte.ts", ".js", ".mjs", ".jsx", ".vue"].flatMap(
          (extension) => [base + extension, bare + extension],
        ),
        ...["index.ts", "index.tsx", "index.js"].map((index) => posix.join(base, index)),
      ]);
    }
    const scoped = /^@weiui\/([a-z0-9-]+)(?:\/(.+))?$/.exec(spec);
    if (!scoped) return undefined;
    const src = `packages/${scoped[1]}/src`;
    const sub = scoped[2];
    if (sub === undefined) return first([`${src}/index.ts`, `${src}/index.tsx`]);
    return first([
      `${src}/${sub}.ts`,
      `${src}/${sub}.tsx`,
      `${src}/${sub}/index.ts`,
      `${src}/${sub}/index.tsx`,
      `${src}/${sub.replaceAll("/", "-")}-entry.ts`,
    ]);
  }
  const targets = {};
  for (const file of files)
    targets[file] = modules[file].imports.map((each) => {
      const target = resolve(file, each.spec);
      const code = each.spec.startsWith(".")
        ? !/\.[a-z0-9]+$/.test(each.spec) || CODE.test(each.spec)
        : /^@weiui\/(?!css\b|tokens\b)/.test(each.spec);
      if (target === undefined && code) unresolved.push({ from: file, spec: each.spec });
      return target;
    });
  /** The files that declare `name` as `module` exports it. */
  function declaring(module, name, seen = new Set()) {
    if (seen.has(module)) return [];
    seen.add(module);
    if (modules[module].declared.includes(name)) return [module];
    const found = [];
    modules[module].imports.forEach((each, index) => {
      const target = targets[module][index];
      if (!each.reexport || target === undefined) return;
      if (each.names === null) found.push(...declaring(target, name, seen));
      else
        for (const one of each.names)
          if (one.as === name) found.push(...declaring(target, one.name, seen));
    });
    return found;
  }
  const imports = {};
  for (const file of files) {
    const edges = new Set();
    modules[file].imports.forEach((each, index) => {
      const target = targets[file][index];
      if (target === undefined) return;
      if (each.names === null) {
        edges.add(target);
        return;
      }
      for (const one of each.names) {
        const found = declaring(target, one.name);
        // Not found by name (a destructured export, a default): the module as a whole.
        for (const declared of found.length > 0 ? found : [target]) edges.add(declared);
      }
    });
    edges.delete(file);
    imports[file] = [...edges].sort();
  }
  return { imports, unresolved };
}

// ───────────────────────────── the model, indexed ─────────────────────────────

/** Lookups over a model (see `loadModel` for its shape): everything the rules ask. */
export function indexModel(model) {
  const lookup = new Map();
  const offer = (name, key) => {
    if (!lookup.has(norm(name))) lookup.set(norm(name), key);
  };
  const blueprints = Object.entries(model.blueprints);
  for (const [key, blueprint] of blueprints) offer(blueprint.name, key);
  for (const [key] of blueprints) offer(posix.basename(key), key);
  for (const [key, blueprint] of blueprints) for (const part of blueprint.parts) offer(part, key);
  const blueprintOf = (name) => lookup.get(norm(name));

  /** The blueprints that use a part of `key`, however indirectly, and `key`. */
  const usedBy = new Map();
  for (const [key, blueprint] of blueprints)
    for (const part of blueprint.uses) {
      const used = blueprintOf(part);
      if (used !== undefined && used !== key)
        usedBy.set(used, (usedBy.get(used) ?? new Set()).add(key));
    }
  function withUsers(keys) {
    const all = new Set();
    const queue = [...keys];
    for (let key = queue.pop(); key !== undefined; key = queue.pop()) {
      if (all.has(key)) continue;
      all.add(key);
      queue.push(...(usedBy.get(key) ?? []));
    }
    return all;
  }

  const fixtureBlueprints = Object.fromEntries(
    model.fixtures.map((fixture) => {
      const tags = model.fixtureTags[fixture];
      // No template to read: the components named in the fixture's own name.
      const names =
        tags ??
        blueprints
          .filter(([, blueprint]) => norm(fixture).includes(norm(blueprint.name)))
          .map(([, blueprint]) => blueprint.name);
      return [fixture, new Set(names.map(blueprintOf).filter((key) => key !== undefined))];
    }),
  );
  /** The fixtures built with a part of one of `keys`, or of a blueprint that uses one. */
  function fixturesOf(keys) {
    const all = withUsers(keys);
    return model.fixtures.filter((fixture) =>
      [...fixtureBlueprints[fixture]].some((key) => all.has(key)),
    );
  }
  /** The scenario components with a scenario on one of `fixtures`. */
  const componentsOn = (fixtures) =>
    Object.entries(model.scenarios)
      .filter(([, { fixtures: mounted }]) => mounted.some((each) => fixtures.includes(each)))
      .map(([component]) => component);

  const componentDirs = [...model.componentDirs].sort((a, b) => a.length - b.length);
  /** The blueprint a runtime's source file is a component of, if it is in a component directory. */
  function componentOf(file) {
    for (const dir of componentDirs) {
      if (!file.startsWith(`${dir}/`)) continue;
      const key = blueprintOf(stem(file.slice(dir.length + 1).split("/")[0]));
      if (key !== undefined) return key;
    }
    return undefined;
  }
  /** A file that sits in a component directory itself: its index, the list of what it holds. */
  const isListing = (file) => componentDirs.includes(posix.dirname(file));
  const runtimeOfFile = (file) =>
    model.runtimes.find((each) => file.startsWith(`packages/${each}/`));

  const importers = new Map();
  for (const [file, targets] of Object.entries(model.imports))
    for (const target of targets) importers.set(target, [...(importers.get(target) ?? []), file]);
  function closure(start, edges, stop = () => false) {
    const seen = new Set();
    const queue = [...start];
    for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
      if (seen.has(file)) continue;
      seen.add(file);
      if (!stop(file)) queue.push(...edges(file));
    }
    return seen;
  }
  const forward = (file) => model.imports[file] ?? [];
  /** Per runtime: every file its page loads, and those it loads without going through a component. */
  const loaded = {};
  const direct = {};
  for (const runtime of model.runtimes) {
    const entry = [model.entries[runtime]].filter(Boolean);
    loaded[runtime] = closure(entry, forward);
    direct[runtime] = closure(entry, forward, (file) => componentOf(file) !== undefined);
  }
  const dependents = (file) => closure([file], (each) => importers.get(each) ?? []);

  const named = new Map();
  for (const users of Object.values(model.blockUsers ?? {}))
    for (const user of users) named.set(user, (named.get(user) ?? 0) + 1);
  const blocksNamedBy = (file) => named.get(file) ?? 0;

  return {
    blueprintOf,
    withUsers,
    fixturesOf,
    componentsOn,
    componentOf,
    isListing,
    blocksNamedBy,
    runtimeOfFile,
    loaded,
    direct,
    dependents,
    allProjects: model.projects.map((project) => project.name),
  };
}

// ───────────────────────────── the rules ─────────────────────────────

/**
 * What one changed file affects: `{ file, rule, scope, reason, projects, runtimes }`, where
 * `runtimes[name]` is `"all"` or a list of fixtures, and `scope` is `none`, `fixtures`,
 * `runtime`, `spec`, `audits` or `full`.
 */
export function decide(file, model, index, context = {}) {
  const every = (value) => Object.fromEntries(model.runtimes.map((runtime) => [runtime, value]));
  const none = (rule, reason) => ({ file, rule, scope: "none", reason });
  const full = (rule, reason) => ({
    file,
    rule,
    scope: "full",
    reason,
    projects: "all",
    runtimes: every("all"),
  });
  /** `runtimes`: name → "all" or blueprint keys. Fixtures are worked out here. */
  function scoped(rule, reason, byRuntime, projects = "all") {
    const runtimes = {};
    const blueprints = new Set();
    for (const [runtime, keys] of Object.entries(byRuntime)) {
      if (keys === "all") runtimes[runtime] = "all";
      else {
        for (const key of index.withUsers(keys)) blueprints.add(key);
        const fixtures = index.fixturesOf(keys);
        if (fixtures.length > 0) runtimes[runtime] = fixtures;
      }
    }
    const names = Object.keys(runtimes);
    if (names.length === 0)
      return none(rule, `${reason}; no fixture is built with ${[...blueprints].join(", ")}`);
    const allOf = names.filter((runtime) => runtimes[runtime] === "all");
    if (allOf.length === model.runtimes.length && projects === "all")
      return full(rule, `${reason}: every runtime's page loads it outside any one component`);
    return {
      file,
      rule,
      scope: allOf.length > 0 ? "runtime" : "fixtures",
      reason,
      projects,
      runtimes,
      blueprints: [...blueprints].sort(),
    };
  }

  const segments = file.split("/");
  if (OUTPUT.test(file)) return none(1, "build or run output");
  if (/\.mdx?$/.test(file)) return none(1, "documentation");
  if (file === "pnpm-lock.yaml")
    return full(1, "the lockfile changed: a dependency of the pages may have");
  if (segments[0] !== "packages" || segments.length < 3) return none(1, "outside packages/");
  const pkg = segments[1];
  const inside = segments.slice(2).join("/");
  const isRuntime = model.runtimes.includes(pkg);

  if (pkg === "css") {
    if (inside === "src/requires.generated.json")
      return none(2, "only the on-demand bundle tool reads it: no page loads it");
    const element = /^src\/elements\/[^/]+\.css$/.test(inside);
    if (!element)
      return full(
        2,
        "a stylesheet every page loads (base, reset, utilities, a11y) or the CSS build",
      );
    const blocks = model.cssBlocks[file] ?? [];
    const named = model.cssComponents?.[file] ?? [];
    if (blocks.length + named.length === 0)
      return full(
        2,
        "the stylesheet is gone, or names no wui- class and no data-wui-component: what it styled is unknown",
      );
    const byRuntime = every(null);
    const keys = [
      ...Object.entries(model.blueprints)
        .filter(([, blueprint]) => blueprint.blocks.some((block) => blocks.includes(block)))
        .map(([key]) => key),
      ...named.map(index.blueprintOf).filter((key) => key !== undefined),
    ];
    for (const runtime of model.runtimes) byRuntime[runtime] = new Set(keys);
    for (const block of blocks)
      for (const user of model.blockUsers[block] ?? []) {
        const runtime = index.runtimeOfFile(user);
        const key = index.componentOf(user);
        if (runtime === undefined)
          return full(2, `${user} (shared by the runtimes) names .${block}`);
        if (byRuntime[runtime] === "all") continue;
        if (key !== undefined) {
          byRuntime[runtime].add(key);
          continue;
        }
        // Shared code that names the class: the components that import it; with none, the
        // runtime — unless the file is a list of everything (an index, the generated anatomy).
        const through = [...index.dependents(user)]
          .filter((each) => index.runtimeOfFile(each) === runtime)
          .map(index.componentOf)
          .filter((each) => each !== undefined);
        if (through.length > 0) for (const each of through) byRuntime[runtime].add(each);
        else if (!index.isListing(user) && index.blocksNamedBy(user) < 10)
          byRuntime[runtime] = "all";
      }
    const styles = [
      ...blocks.map((block) => `.${block}`),
      ...named.map((name) => `[data-wui-component="${name}"]`),
    ].join(", ");
    // A fixture that writes the class itself.
    const own = model.fixtures.filter((fixture) =>
      (model.fixtureBlocks[fixture] ?? []).some((block) => blocks.includes(block)),
    );
    const decision = scoped(2, `styles ${styles}`, byRuntime);
    if (decision.scope === "none" && own.length === 0)
      return full(2, `no blueprint, component or fixture names ${styles}: who uses it is unknown`);
    if (own.length > 0 && decision.scope !== "full") {
      decision.runtimes ??= {};
      for (const runtime of model.runtimes)
        if (decision.runtimes[runtime] !== "all")
          decision.runtimes[runtime] = [
            ...new Set([...(decision.runtimes[runtime] ?? []), ...own]),
          ];
      if (decision.scope === "none")
        Object.assign(decision, { scope: "fixtures", projects: "all" });
    }
    return decision;
  }
  if (pkg === "tokens") return full(2, "the tokens: every page's colors, sizes and motion");

  if (pkg === "browser-tests") {
    if (inside === "known/findings.json") {
      const changed = context.findingsDiff?.();
      if (!Array.isArray(changed))
        return full(3, "the recorded findings changed and cannot be compared with the base");
      const known = changed.filter(
        (each) =>
          index.allProjects.includes(each.project) &&
          model.runtimes.includes(each.runtime) &&
          model.fixtures.includes(each.fixture),
      );
      if (known.length !== changed.length)
        return full(
          3,
          "the recorded findings name a project, runtime or fixture the tests do not have",
        );
      if (known.length === 0) return none(3, "the recorded findings are the same as the base's");
      return {
        file,
        rule: 3,
        scope: "audits",
        reason: `recorded findings differ from the base for ${known.length} audit(s)`,
        audits: known,
      };
    }
    const spec = /^tests\/([^/]+\.spec\.ts)$/.exec(inside)?.[1];
    if (spec !== undefined)
      return model.specs[spec] === undefined
        ? none(3, "a spec no project of the matrix runs")
        : { file, rule: 3, scope: "spec", reason: "the spec itself changed", spec };
    const page = /^pages\/([^/]+)\.html$/.exec(inside)?.[1];
    if (page !== undefined && model.runtimes.includes(page))
      return scoped(3, "that runtime's page", { [page]: "all" });
    if (!inside.startsWith("src/"))
      return full(
        3,
        "the Playwright config, the harness or the known-failure list: every test reads it",
      );
  }

  if (pkg === "scenarios") {
    const components = model.scenarioFiles[file];
    if (components !== undefined) {
      const fixtures = [
        ...new Set(components.flatMap((component) => model.scenarios[component]?.fixtures ?? [])),
      ];
      if (fixtures.length === 0) return full(4, "its scenarios mount no known fixture");
      return {
        file,
        rule: 4,
        scope: "fixtures",
        reason: `the scenarios of ${components.join(", ")}`,
        projects: "all",
        runtimes: every(fixtures),
        components,
      };
    }
  }

  let blueprintRule;
  if (pkg === "core" && inside.startsWith("src/blueprint/")) {
    const key = /^src\/blueprint\/components\/(.+)\.ts$/.exec(inside)?.[1];
    if (key === undefined)
      return full(5, "the blueprint format: every component is generated from it");
    if (model.blueprints[key] !== undefined)
      blueprintRule = scoped(5, `the blueprint of ${model.blueprints[key].name}`, every([key]));
    else {
      const users = [...index.dependents(file)]
        .map((each) => /^packages\/core\/src\/blueprint\/components\/(.+)\.ts$/.exec(each)?.[1])
        .filter((each) => each !== undefined && model.blueprints[each] !== undefined);
      if (users.length === 0)
        return full(
          5,
          "a shared blueprint file no blueprint is known to import (or the list of blueprints)",
        );
      blueprintRule = scoped(5, "a blueprint file shared by some blueprints", every(users));
    }
    if (blueprintRule.scope === "full") return blueprintRule;
  }

  const loading = model.runtimes.filter((runtime) => index.loaded[runtime].has(file));
  if (
    CODE.test(file) &&
    model.imports[file] !== undefined &&
    (loading.length > 0 || inside.startsWith("src/"))
  ) {
    if (loading.length === 0) return blueprintRule ?? none(6, "no fixture page loads it");
    const own = index.componentOf(file);
    const dependents = [...index.dependents(file)];
    const byRuntime = {};
    for (const runtime of loading) {
      if (own === undefined && index.direct[runtime].has(file)) {
        byRuntime[runtime] = "all";
        continue;
      }
      const keys = new Set(own !== undefined && index.runtimeOfFile(file) === runtime ? [own] : []);
      for (const each of dependents) {
        const key = index.componentOf(each);
        if (key !== undefined && index.runtimeOfFile(each) === runtime) keys.add(key);
      }
      byRuntime[runtime] = keys.size > 0 ? keys : "all";
    }
    const controller = model.controllerFiles.includes(file);
    const wide = Object.values(byRuntime).some((keys) => keys === "all");
    const decision = scoped(
      7,
      controller
        ? "a controller: the components that import it"
        : own !== undefined
          ? `a file of the ${index.runtimeOfFile(file)} component ${model.blueprints[own].name}`
          : wide
            ? "shared code a fixture, the provider or the page driver loads directly"
            : "shared code reached only through the components that import it",
      byRuntime,
    );
    return blueprintRule === undefined ? decision : merge(blueprintRule, decision, model);
  }
  if (blueprintRule !== undefined) return blueprintRule;

  if (isRuntime)
    return scoped(
      8,
      /^scripts\/generate\.ts$/.test(inside)
        ? "the generator of every component of this runtime"
        : "not a source file a page is known to load (or a deleted one): the whole runtime to be safe",
      { [pkg]: "all" },
    );
  if (WATCHED.includes(pkg))
    return full(8, `an unrecognised path under packages/${pkg}: everything, to be safe`);
  return none(8, `packages/${pkg} is not on any fixture page`);
}

/** Two decisions about one file, as one. */
function merge(first, second, model) {
  if (second.scope === "none") return first;
  if (first.scope === "none") return second;
  if (second.scope === "full") return second;
  const runtimes = { ...first.runtimes };
  for (const [runtime, fixtures] of Object.entries(second.runtimes ?? {}))
    runtimes[runtime] =
      fixtures === "all" || runtimes[runtime] === "all"
        ? "all"
        : [...new Set([...(runtimes[runtime] ?? []), ...fixtures])];
  return {
    ...first,
    reason: `${first.reason}; ${second.reason}`,
    runtimes,
    scope: model.runtimes.some((runtime) => runtimes[runtime] === "all") ? "runtime" : first.scope,
  };
}

/**
 * The plan for `files`: every decision, and per project what to run. Counts here are the model's
 * (`tests`: titles matched by the grep); the command line then asks Playwright for its own.
 */
export function computePlan(files, model, options = {}) {
  const index = indexModel(model);
  const decisions = [...new Set(files)].sort().map((file) => decide(file, model, index, options));
  const selection = new Map(
    index.allProjects.map((project) => [
      project,
      { files: new Set(), runtimes: new Map(), other: new Set() },
    ]),
  );
  const of = (project, runtime) => {
    const runtimes = selection.get(project).runtimes;
    if (!runtimes.has(runtime))
      runtimes.set(runtime, { all: false, audits: new Set(), components: new Set() });
    return runtimes.get(runtime);
  };
  for (const decision of decisions) {
    if (decision.scope === "none") continue;
    if (decision.scope === "spec") {
      for (const project of model.projects)
        if (project.specs.includes(decision.spec))
          selection.get(project.name).files.add(decision.spec);
      continue;
    }
    if (decision.scope === "audits") {
      for (const { project, runtime, fixture } of decision.audits)
        of(project, runtime).audits.add(fixture);
      continue;
    }
    for (const project of index.allProjects)
      for (const [runtime, fixtures] of Object.entries(decision.runtimes)) {
        const chosen = of(project, runtime);
        if (fixtures === "all") chosen.all = true;
        else {
          for (const fixture of fixtures) chosen.audits.add(fixture);
          for (const component of [...index.componentsOn(fixtures), ...(decision.components ?? [])])
            chosen.components.add(component);
        }
      }
  }

  const projects = [];
  for (const project of model.projects) {
    const chosen = selection.get(project.name);
    const kinds = (kind) => project.specs.filter((spec) => model.specs[spec]?.kind === kind);
    const touched = (runtime, fixtures) => {
      const one = chosen.runtimes.get(runtime);
      if (one === undefined) return false;
      return one.all || fixtures.length === 0 || fixtures.some((each) => one.audits.has(each));
    };
    // The specs written by hand for some fixtures of some runtimes (ai-*.spec.ts): whole, when
    // one of their fixtures is chosen for one of their runtimes.
    for (const spec of kinds("other")) {
      const { fixtures = [], runtimes = [] } = model.specs[spec];
      const pages = runtimes.length > 0 ? runtimes : model.runtimes;
      if (pages.some((runtime) => touched(runtime, fixtures))) chosen.files.add(spec);
    }
    const everything =
      model.runtimes.every((runtime) => chosen.runtimes.get(runtime)?.all) &&
      kinds("other").every((spec) => chosen.files.has(spec));
    const terms = [];
    for (const spec of [...chosen.files].sort()) terms.push(`${escapeRegExp(spec)} `);
    const matrix = [...kinds("scenario"), ...kinds("audit")].filter(
      (spec) => !chosen.files.has(spec),
    );
    const whole = model.runtimes.filter((runtime) => chosen.runtimes.get(runtime)?.all);
    if (whole.length > 0 && matrix.length > 0)
      terms.push(`${alternation(matrix)} ${alternation(whole)} `);
    // Runtimes that run the same components and fixtures share a term.
    const groups = new Map();
    for (const [runtime, one] of chosen.runtimes) {
      if (one.all) continue;
      const key = JSON.stringify([[...one.components].sort(), [...one.audits].sort()]);
      groups.set(key, [...(groups.get(key) ?? []), runtime]);
    }
    for (const [key, runtimes] of groups) {
      const [components, audits] = JSON.parse(key);
      const scenarios = kinds("scenario").filter((spec) => !chosen.files.has(spec));
      const auditSpecs = kinds("audit").filter((spec) => !chosen.files.has(spec));
      if (components.length > 0 && scenarios.length > 0)
        terms.push(
          `${alternation(scenarios)} ${alternation(runtimes)} ${alternation(components)}/`,
        );
      if (audits.length > 0 && auditSpecs.length > 0)
        terms.push(`${alternation(auditSpecs)} ${alternation(runtimes)} ${alternation(audits)}$`);
    }
    if (terms.length === 0) continue;
    const grep = everything ? null : `^${escapeRegExp(project.name)} (?:${terms.join("|")})`;
    const all = project.specs.flatMap((spec) =>
      (model.tests[spec] ?? []).map((title) => `${project.name} ${spec} ${title}`),
    );
    const pattern = grep === null ? null : new RegExp(grep);
    projects.push({
      project: project.name,
      full: grep === null,
      grep,
      tests: pattern === null ? all.length : all.filter((title) => pattern.test(title)).length,
      of: all.length,
      argv: [
        "node",
        "../../scripts/playwright-guard.mjs",
        "--project",
        project.name,
        ...(grep === null ? [] : ["--grep", grep]),
      ],
    });
  }

  const everyTest = model.projects.reduce(
    (sum, project) =>
      sum + project.specs.reduce((n, spec) => n + (model.tests[spec]?.length ?? 0), 0),
    0,
  );
  const selected = projects.reduce((sum, project) => sum + project.tests, 0);
  const needsBuild = decisions.some(
    (decision) => decision.scope !== "none" && /^packages\/(?:css|tokens)\//.test(decision.file),
  );
  return {
    version: 1,
    changed: decisions.map((decision) => decision.file),
    decisions,
    full: projects.length === model.projects.length && projects.every((project) => project.full),
    fullReasons: decisions
      .filter((decision) => decision.scope === "full")
      .map((decision) => `${decision.file}: ${decision.reason}`),
    cwd: BROWSER_TESTS,
    projects,
    total: {
      tests: selected,
      of: everyTest,
      saved: everyTest - selected,
      share: everyTest === 0 ? 0 : Math.round((selected / everyTest) * 1000) / 1000,
      estimatedMinutes: everyTest === 0 ? 0 : Math.ceil((selected / everyTest) * FULL_MINUTES),
    },
    prerequisites: [
      ...(needsBuild
        ? ["pnpm --filter @weiui/tokens --filter @weiui/css build (the pages load both from dist)"]
        : []),
      ...(projects.length > 0
        ? ["no stale page server on the port: the pages are built when the server starts"]
        : []),
    ],
    warnings: [...(model.warnings ?? [])],
  };
}

// ───────────────────────────── reading the repository ─────────────────────────────

const repoPath = (path) => relative(ROOT, path).replaceAll("\\", "/");

function walk(dir, visit) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (OUTPUT.test(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, visit);
    else visit(path);
  }
}

/** Every Playwright run goes through the guard: `playwright test` with a clock and a sweep. */
const GUARD = join(ROOT, "scripts", "playwright-guard.mjs");

function playwright(args, extra = {}) {
  const env = { ...process.env, ...extra.env };
  delete env.WUI_SHOTS;
  return spawnSync(process.execPath, [GUARD, ...args], {
    cwd: join(ROOT, BROWSER_TESTS),
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
    env,
  });
}

/** Everything the rules read, from the repository as it is now. Plain data: `--dump-model` prints it. */
export async function loadModel() {
  const warnings = [];
  process.noDeprecation = true;
  const { tsImport } = await import("tsx/esm/api");
  const load = (path) => tsImport(pathToFileURL(join(ROOT, path)).href, import.meta.url);

  // The tests, from Playwright.
  const listed = playwright(["--list", "--reporter=json"]);
  let catalog;
  try {
    catalog = JSON.parse(listed.stdout);
  } catch {
    throw new Error(`playwright test --list failed:\n${listed.stderr || listed.stdout}`);
  }
  const tests = {};
  const specProjects = {};
  (function read(suites, path) {
    for (const suite of suites ?? []) {
      const here = suite.title === suite.file ? path : [...path, suite.title];
      for (const spec of suite.specs ?? []) {
        const file = spec.file.replaceAll("\\", "/");
        const title = [...here, spec.title].join(" ");
        specProjects[file] ??= new Set();
        for (const test of spec.tests) specProjects[file].add(test.projectName);
        tests[file] ??= new Set();
        tests[file].add(title);
      }
      read(suite.suites, here);
    }
  })(catalog.suites, []);
  for (const file of Object.keys(tests)) tests[file] = [...tests[file]];
  const projects = catalog.config.projects.map((project) => ({
    name: project.name,
    specs: Object.keys(tests)
      .filter((file) => specProjects[file].has(project.name))
      .sort(),
  }));
  const counted = projects.reduce(
    (sum, project) => sum + project.specs.reduce((n, spec) => n + tests[spec].length, 0),
    0,
  );
  if (listedTotal(catalog) !== counted)
    warnings.push(`the model counts ${counted} tests, Playwright lists ${listedTotal(catalog)}`);

  // The runtimes and their pages.
  const pages = join(ROOT, BROWSER_TESTS, "pages");
  const runtimes = [];
  const entries = {};
  for (const page of readdirSync(pages).filter((name) => name.endsWith(".html"))) {
    const runtime = page.replace(/\.html$/, "");
    const script = /<script[^>]*\ssrc="([^"]+)"/.exec(readFileSync(join(pages, page), "utf8"))?.[1];
    if (script === undefined) continue;
    entries[runtime] = posix.join(BROWSER_TESTS, "pages", script);
    runtimes.push(runtime);
  }
  // In the order the tests name them, where they do.
  const order = Object.values(tests)
    .flat()
    .map((title) => title.split(" ")[0]);
  runtimes.sort((a, b) => order.indexOf(a) - order.indexOf(b));

  // The scenarios.
  const scenarioModule = await load("packages/scenarios/src/index.ts");
  const scenarios = {};
  for (const { component, scenarios: list } of scenarioModule.behaviorScenarios)
    scenarios[component] = {
      count: list.length,
      fixtures: [...new Set(list.map((scenario) => scenario.fixture))],
    };
  const fixtures = Object.keys(scenarioModule.fixtureContracts);
  const scenarioFiles = {};
  const scenarioDir = "packages/scenarios/src/components";
  for (const name of readdirSync(join(ROOT, scenarioDir)).filter((each) => /\.tsx?$/.test(each))) {
    const exported = Object.values(await load(`${scenarioDir}/${name}`)).flat();
    const components = exported
      .filter((each) => typeof each?.component === "string" && Array.isArray(each.scenarios))
      .map((each) => each.component);
    if (components.length > 0) scenarioFiles[`${scenarioDir}/${name}`] = [...new Set(components)];
  }

  // The specs: by what their titles are.
  const specs = {};
  const prefix = new RegExp(`^${alternation(runtimes)} (.+)$`);
  const keys = new Set(scenarioModule.scenarioCases().map((each) => each.key));
  for (const [file, titles] of Object.entries(tests)) {
    const rest = titles.map((title) => prefix.exec(title)?.[1]);
    if (rest.every((each) => each !== undefined && keys.has(each)))
      specs[file] = { kind: "scenario" };
    else if (rest.every((each) => each !== undefined && fixtures.includes(each)))
      specs[file] = { kind: "audit" };
    else {
      const text = readFileSync(join(ROOT, BROWSER_TESTS, "tests", file), "utf8");
      specs[file] = {
        kind: "other",
        fixtures: fixtures.filter((fixture) =>
          new RegExp(`(?<![\\w-])${escapeRegExp(fixture)}(?![\\w-])`).test(text),
        ),
        runtimes: runtimes.filter((runtime) => text.includes(`/${runtime}.html`)),
      };
    }
  }

  // The blueprints.
  const blueprintModule = await load("packages/core/src/blueprint/index.ts");
  const blueprints = {};
  for (const [key, blueprint] of Object.entries(blueprintModule.blueprintFiles)) {
    const uses = new Set();
    const blocks = new Set();
    (function read(value) {
      if (typeof value === "string") for (const block of blocksIn(value)) blocks.add(block);
      else if (Array.isArray(value)) value.forEach(read);
      else if (value !== null && typeof value === "object") {
        if (value.$ === "use" && typeof value.part === "string") uses.add(value.part);
        Object.values(value).forEach(read);
      }
    })(blueprint);
    blueprints[key] = {
      name: blueprint.name,
      parts: Object.keys(blueprint.parts ?? {}),
      uses: [...uses],
      blocks: [...blocks],
    };
  }

  // What each fixture is built of: Vue's templates.
  const fixtureTags = {};
  const fixtureBlocks = {};
  try {
    const vue = await load("packages/vue/src/__tests__/behavior/fixtures/index.ts");
    for (const [fixture, component] of Object.entries(vue.vueFixtures)) {
      if (typeof component?.template !== "string") continue;
      fixtureTags[fixture] = [
        ...new Set([...component.template.matchAll(/<([A-Z][A-Za-z0-9]*)/g)].map((tag) => tag[1])),
      ];
      fixtureBlocks[fixture] = [...blocksIn(component.template)];
    }
  } catch (error) {
    warnings.push(
      `Vue's fixture templates could not be read (${error.message}): fixtures are matched to components by name only`,
    );
  }
  const untagged = fixtures.filter((fixture) => fixtureTags[fixture] === undefined);
  if (untagged.length > 0 && Object.keys(fixtureTags).length > 0)
    warnings.push(`matched to components by name only (no Vue template): ${untagged.join(", ")}`);

  // The sources and their import graph.
  const sources = {};
  for (const pkg of readdirSync(join(ROOT, "packages"))) {
    const dir = join(ROOT, "packages", pkg);
    if (!statSync(dir).isDirectory()) continue;
    walk(dir, (path) => {
      if (CODE.test(path)) sources[repoPath(path)] = readFileSync(path, "utf8");
    });
  }
  const { imports, unresolved } = buildGraph(sources);
  const controllerFiles = Object.keys(sources).filter((file) =>
    /export\s+function\s+create\w+Controller\b/.test(sources[file]),
  );

  // The component directories: most of their entries are named after blueprints.
  const index = indexModel({
    blueprints,
    fixtures: [],
    fixtureTags: {},
    scenarios: {},
    componentDirs: [],
    runtimes: [],
    entries: {},
    imports: {},
    projects: [],
    specs: {},
  });
  const componentDirs = [];
  for (const runtime of runtimes) {
    const src = join(ROOT, "packages", runtime, "src");
    if (!existsSync(src)) continue;
    (function look(dir) {
      const names = readdirSync(dir, { withFileTypes: true }).filter(
        (entry) => entry.name !== "__tests__" && stem(entry.name) !== "index",
      );
      const named = (entry) => index.blueprintOf(stem(entry.name)) !== undefined;
      const matching = names.filter(named);
      const holds = matching.length >= 5 && matching.length / names.length >= 0.6;
      if (holds) componentDirs.push(repoPath(dir));
      // A component's own folder is not looked into: its files are that component's.
      for (const entry of names)
        if (entry.isDirectory() && !(holds && named(entry))) look(join(dir, entry.name));
    })(src);
  }

  // The stylesheets' blocks, and who names each block outside the tests.
  const cssBlocks = {};
  const cssComponents = {};
  const elements = join(ROOT, "packages/css/src/elements");
  for (const name of readdirSync(elements).filter((each) => each.endsWith(".css"))) {
    const css = readFileSync(join(elements, name), "utf8");
    cssBlocks[`packages/css/src/elements/${name}`] = [...blocksStyled(css)];
    cssComponents[`packages/css/src/elements/${name}`] = [...componentsStyled(css)];
  }
  const styled = new Set(Object.values(cssBlocks).flat());
  const model = {
    runtimes,
    entries,
    projects,
    specs,
    tests,
    scenarios,
    scenarioFiles,
    fixtures,
    fixtureTags,
    fixtureBlocks,
    blueprints,
    imports,
    controllerFiles,
    componentDirs,
    cssBlocks,
    cssComponents,
    blockUsers: {},
    warnings,
  };
  const loaded = indexModel(model).loaded;
  const onAPage = new Set(runtimes.flatMap((runtime) => [...loaded[runtime]]));
  for (const file of onAPage) {
    if (file.includes("/__tests__/") || sources[file] === undefined) continue;
    for (const block of blocksIn(sources[file]))
      if (styled.has(block)) model.blockUsers[block] = [...(model.blockUsers[block] ?? []), file];
  }
  const lost = unresolved.filter((each) => onAPage.has(each.from));
  if (lost.length > 0)
    warnings.push(
      `imports of page code that could not be followed (their targets count as not loaded): ${lost
        .slice(0, 8)
        .map((each) => `${each.from} → ${each.spec}`)
        .join("; ")}${lost.length > 8 ? ` … ${lost.length} in all` : ""}`,
    );
  return model;
}

const listedTotal = (catalog) =>
  (function count(suites) {
    return (suites ?? []).reduce(
      (sum, suite) =>
        sum +
        (suite.specs ?? []).reduce((n, spec) => n + spec.tests.length, 0) +
        count(suite.suites),
      0,
    );
  })(catalog.suites);

// Changed files (committed since the base, uncommitted, untracked): scripts/lib/changed-files.mjs,
// shared with scripts/check-changed.mjs.
export { changedFiles };

/** The (project, runtime, fixture) entries of known/findings.json that differ from the base's. */
function findingsDiff(base) {
  const path = `${BROWSER_TESTS}/known/findings.json`;
  try {
    const from = git("merge-base", base, "HEAD").trim();
    const before = JSON.parse(git("show", `${from}:${path}`));
    const after = JSON.parse(readFileSync(join(ROOT, path), "utf8"));
    const changed = [];
    for (const project of new Set([...Object.keys(before), ...Object.keys(after)]))
      for (const runtime of new Set([
        ...Object.keys(before[project] ?? {}),
        ...Object.keys(after[project] ?? {}),
      ]))
        for (const fixture of new Set([
          ...Object.keys(before[project]?.[runtime] ?? {}),
          ...Object.keys(after[project]?.[runtime] ?? {}),
        ]))
          if (
            JSON.stringify(before[project]?.[runtime]?.[fixture]) !==
            JSON.stringify(after[project]?.[runtime]?.[fixture])
          )
            changed.push({ project, runtime, fixture });
    return changed;
  } catch {
    return null;
  }
}

// ───────────────────────────── the command line ─────────────────────────────

function parseArgs(argv) {
  const options = { mode: "plan", base: "HEAD", passthrough: [] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const value = () => {
      const next = arg.includes("=") ? arg.slice(arg.indexOf("=") + 1) : argv[++i];
      if (next === undefined) throw new Error(`${arg} takes a value`);
      return next;
    };
    if (arg === "--") {
      options.passthrough = argv.slice(i + 1);
      break;
    }
    if (arg === "plan" || arg === "run") options.mode = arg;
    else if (arg === "--json") options.json = true;
    else if (arg === "--dump-model") options.dumpModel = true;
    else if (arg.startsWith("--base")) options.base = value();
    else if (arg.startsWith("--files")) options.files = fileList(value());
    else if (arg.startsWith("--project-timeout")) options.projectTimeout = Number(value());
    else if (arg.startsWith("--project")) options.projects = value().split(",");
    else if (arg.startsWith("--port")) options.port = Number(value());
    else throw new Error(`unknown argument ${arg}`);
  }
  return options;
}

function summary(plan) {
  const lines = [];
  lines.push(`Changed files: ${plan.changed.length}`);
  for (const decision of plan.decisions) {
    const what =
      decision.scope === "none"
        ? "nothing"
        : decision.scope === "full"
          ? "EVERYTHING"
          : decision.scope === "spec"
            ? `spec ${decision.spec}`
            : decision.scope === "audits"
              ? `${decision.audits.length} audit(s)`
              : Object.entries(decision.runtimes)
                  .map(([runtime, fixtures]) =>
                    fixtures === "all"
                      ? `${runtime}: all`
                      : `${runtime}: ${fixtures.length} fixture(s)`,
                  )
                  .join(", ");
    lines.push(`  ${decision.file}\n    rule ${decision.rule} → ${what} — ${decision.reason}`);
  }
  if (plan.projects.length === 0) lines.push("无需运行: no browser test is affected.");
  else {
    lines.push("Projects:");
    for (const project of plan.projects)
      lines.push(
        `  ${project.project.padEnd(24)} ${String(project.tests).padStart(5)} / ${project.of}${project.full ? "  (the whole project)" : ""}`,
      );
    lines.push(
      `Total: ${plan.total.tests} of ${plan.total.of} tests (${(plan.total.share * 100).toFixed(1)}%), ${plan.total.saved} saved; about ${plan.total.estimatedMinutes} of ${FULL_MINUTES} min.`,
    );
    for (const each of plan.prerequisites) lines.push(`First: ${each}`);
  }
  for (const warning of plan.warnings) lines.push(`Warning: ${warning}`);
  return lines.join("\n");
}

/** Playwright's own count for each project's grep; a difference from the model's is a warning. */
async function countWithPlaywright(plan) {
  const env = { ...process.env };
  delete env.WUI_SHOTS;
  const list = (project) =>
    new Promise((resolve) => {
      const child = spawn(process.execPath, [GUARD, "--list", ...project.argv.slice(2)], {
        cwd: join(ROOT, BROWSER_TESTS),
        env,
        stdio: ["ignore", "pipe", "ignore"],
      });
      let out = "";
      child.stdout.on("data", (chunk) => {
        out = (out + chunk).slice(-400);
      });
      child.on("close", () => resolve(Number(/Total: (\d+) tests? in/.exec(out)?.[1] ?? 0)));
      child.on("error", () => resolve(0));
    });
  const counts = [];
  for (let i = 0; i < plan.projects.length; i += 4)
    counts.push(...(await Promise.all(plan.projects.slice(i, i + 4).map(list))));
  for (const [i, project] of plan.projects.entries()) {
    const count = counts[i];
    if (count !== project.tests)
      plan.warnings.push(
        `${project.project}: the titles the plan was built from match ${project.tests} tests, playwright --list finds ${count}; Playwright's number is used`,
      );
    plan.total.tests += count - project.tests;
    project.tests = count;
  }
  const { tests, of } = plan.total;
  Object.assign(plan.total, {
    saved: of - tests,
    share: of === 0 ? 0 : Math.round((tests / of) * 1000) / 1000,
    estimatedMinutes: of === 0 ? 0 : Math.ceil((tests / of) * FULL_MINUTES),
  });
}

async function answers(port) {
  try {
    const response = await fetch(`http://127.0.0.1:${port}/react.html`, {
      signal: AbortSignal.timeout(2000),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/** Runs the plan, a project at a time. Resolves to the exit code. */
async function run(plan, options) {
  const env = { ...process.env };
  // The port the Playwright config and the page server read (WUI_PORT, 4517 when unset).
  const port = options.port ?? Number(env.WUI_PORT ?? 4517);
  const minutes = options.projectTimeout ?? 30;
  env.WUI_PORT = String(port);
  delete env.WUI_SHOTS;
  const cwd = join(ROOT, BROWSER_TESTS);
  // One page build for the whole plan: Playwright reuses a server that answers (not on CI, where
  // each invocation starts its own). The server is this script's own, so it is watched as the
  // guard watches a run: ended by PID with everything it started, even if this script is killed.
  let server;
  let serverTree;
  if (!process.env.CI) {
    if (await answers(port))
      console.log(
        `A server already answers on port ${port}: its pages are used as they were built.`,
      );
    else {
      server = spawn(process.execPath, ["scripts/serve.mjs", String(port)], {
        cwd,
        env,
        stdio: "inherit",
      });
      serverTree = watchTree(server.pid, { label: "page-server" });
      const until = Date.now() + 180_000;
      while (!(await answers(port))) {
        if (server.exitCode !== null || Date.now() > until) {
          serverTree.close();
          console.error("The fixture pages did not build or the server did not start.");
          return 1;
        }
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }
  }
  const stop = () => serverTree?.close();
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"])
    process.on(signal, () => {
      stop();
      process.exit(130);
    });
  const results = [];
  try {
    for (const project of plan.projects) {
      console.log(
        `\n▶ ${project.project}: ${project.tests} tests${project.full ? " (the whole project)" : ""}`,
      );
      const started = Date.now();
      // The guard ends the project's run at the limit, or sooner when it stalls, prints why on
      // stderr and exits 124.
      const child = spawn(
        process.execPath,
        [GUARD, `--limit=${minutes * 60}`, ...project.argv.slice(2), ...options.passthrough],
        { cwd, env, stdio: "inherit" },
      );
      const exitCode = await new Promise((resolve) => {
        child.on("exit", (code) => resolve(code ?? 1));
        child.on("error", () => resolve(1));
      });
      const timedOut = exitCode === 124;
      results.push({
        project: project.project,
        tests: project.tests,
        status: timedOut ? "timeout" : exitCode === 0 ? "passed" : "failed",
        exitCode: timedOut ? 124 : exitCode,
        seconds: Math.round((Date.now() - started) / 1000),
      });
    }
  } finally {
    stop();
  }
  console.log("\nResults:");
  for (const result of results)
    console.log(
      `  ${result.status === "passed" ? "PASS" : result.status === "timeout" ? `TIMEOUT (stalled or over ${minutes} min)` : "FAIL"}  ${result.project.padEnd(24)} ${result.tests} tests, ${result.seconds}s`,
    );
  const ok = results.every((result) => result.status === "passed");
  console.log(JSON.stringify({ ok, results }));
  return ok ? 0 : 1;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const model = await loadModel();
  if (options.dumpModel) return void console.log(JSON.stringify(model));
  const files = options.files ?? changedFiles(options.base);
  const impact = dependencyImpact(files, { base: options.base, explicit: Boolean(options.files) });
  const licenses = licenseManifests(files, {
    base: options.base,
    explicit: Boolean(options.files),
  });
  const plan = computePlan(
    browserInputs(
      files.filter((file) => !licenses.includes(file)),
      impact,
    ),
    model,
    {
      findingsDiff: () => findingsDiff(options.base),
    },
  );
  plan.dependencies = impact;
  plan.changed = files;
  plan.base = options.files ? null : options.base;
  if (options.projects) {
    // Only these projects of the plan: the total is then of what is left.
    plan.projects = plan.projects.filter((project) => options.projects.includes(project.project));
    plan.total.tests = plan.projects.reduce((sum, project) => sum + project.tests, 0);
    plan.full = false;
  }
  if (plan.projects.length > 0) await countWithPlaywright(plan);
  if (options.json) console.log(JSON.stringify(plan));
  else console.log(summary(plan));
  if (options.mode !== "run") return;
  if (plan.projects.length === 0) {
    if (options.json) console.error("无需运行: no browser test is affected.");
    return;
  }
  if (options.json) console.error(summary(plan));
  process.exitCode = await run(plan, options);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  main().catch((error) => {
    console.error(`browser-affected: ${error.message}`);
    process.exit(2);
  });
