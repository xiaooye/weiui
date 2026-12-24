// What each step of `pnpm verify` reads, and so which changed files can affect it: the table
// `scripts/check-changed.mjs` plans from.
//
// THREE KINDS OF STEP.
//   - `build`, `typecheck`, `test` are turbo tasks of each package. What one package's task reads
//     is what turbo hashes for it: `turbo.json`'s `inputs` (read from the file on every run, so the
//     plan and the cache agree) plus, through `dependsOn: ["^build"]`, the build of every workspace
//     package it depends on. A task is affected when a changed file is one of its inputs or one of
//     its dependencies' builds is affected. A package that reads another's files without depending
//     on it declares them in `turbo.json` (`$TURBO_ROOT$/…`); `CROSS_READS` below says why each.
//   - every other step is a script that reads files: `reads` (globs from the repository root),
//     `scripts` (its entry files; the files they import are followed and added), and `builtFrom`
//     (packages whose build output it reads: any change to one of their builds affects it).
//     `build: true` means it needs those builds first, so the plan builds them.
//   - `always`: cheap steps that run on any change.
//
// A changed file in `GLOBAL` (dependencies, the workspace, the task graph, the TypeScript base)
// affects every step. When in doubt a step is listed as reading a file: running a check that was
// not needed costs seconds, skipping one that was needed lets a failure through.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { fileURLToPath } from "node:url";

import { browserInputs } from "./dependency-impact.mjs";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

/** Files whose change can change every step. */
export const GLOBAL = [
  "package.json",
  "pnpm-lock.yaml",
  "pnpm-workspace.yaml",
  ".npmrc",
  "turbo.json",
  "tsconfig.base.json",
];

/** What a build or a run writes: never an input of a step. */
export const OUTPUT =
  /(?:^|\/)(?:dist|node_modules|\.next|\.turbo|\.open-next|coverage|playwright-report|test-results)(?:\/|$)/;

const RUNTIMES = ["react", "vue", "svelte", "elements"];
const UI = "@wx-dev/ui";

/**
 * The files a package's turbo task reads outside its own directory and outside the packages it
 * declares as dependencies. `turbo.json` lists each as a `$TURBO_ROOT$/…` input of that task (a
 * test checks the two agree); without it turbo would replay a stale result after such a file
 * changed.
 */
export const CROSS_READS = {
  [`${UI}#build`]: {
    reads: [
      "LICENSE",
      "packages/cli/README.md",
      "packages/mcp/README.md",
      "scripts/lib/assembled.mjs",
      "scripts/lib/scratch-dir.mjs",
    ],
    why: "The assembled companions ship their README and all three ship the license.",
  },
  ...Object.fromEntries(
    ["core", "genui"].map((name) => [
      `@weiui/${name}#build`,
      { reads: ["scripts/lib/compile.mjs"], why: "Shared incremental TypeScript emitter." },
    ]),
  ),
  "@weiui/core#test": {
    reads: ["packages/css/src/utilities/layout.css", "packages/tokens/src/primitives/spacing.json"],
    why: "src/__tests__/layout.test.ts reads the layout utilities and the spacing scale it mirrors.",
  },
  ...Object.fromEntries(
    RUNTIMES.flatMap((runtime) =>
      ["build", "typecheck", "test"].map((task) => [
        `@weiui/${runtime}#${task}`,
        {
          reads: [
            "packages/scenarios/src/**",
            ...(task === "build" && ["react", "vue"].includes(runtime)
              ? ["scripts/lib/compile.mjs"]
              : []),
          ],
          why: "tsconfig paths and the Vitest aliases point at @weiui/scenarios' sources, which the package does not declare.",
        },
      ]),
    ),
  ),
  "@weiui/browser-tests#typecheck": {
    reads: [
      ...["core", ...RUNTIMES].map((name) => `packages/${name}/src/**`),
      "packages/elements/scripts/**",
    ],
    why: "the adapters import the runtimes' behavior fixtures and Core's inspector by relative path; Elements' fixtures import its generated anatomy.",
  },
  "@weiui/composer-engine#build": {
    reads: ["packages/elements/scripts/**", "scripts/baselines/api/**", "scripts/lib/compile.mjs"],
    why: "scripts/catalog.ts imports Elements' markup.ts and generated anatomy by relative path (Elements is not a declared dependency) and reads the entry points' exported names in scripts/baselines/api; Core's blueprints and GenUI's catalog are read from the declared dependencies' sources, so their changes arrive through ^build.",
  },
  ...Object.fromEntries(
    ["cli", "mcp"].flatMap((unit) =>
      ["build", "typecheck", "test"].map((task) => {
        const migration = unit === "cli" && task === "test";
        return [
          `@weiui/${unit}#${task}`,
          {
            reads: ["packages/ui/package.json", ...(migration ? ["MIGRATION.md"] : [])],
            why:
              "Skills and MCP report the public package version." +
              (migration ? " The CLI migration suite also reads MIGRATION.md." : ""),
          },
        ];
      }),
    ),
  ),
  "@weiui/docs#build:registry": {
    reads: [
      "tsconfig.base.json",
      "packages/ui/package.json",
      "packages/mcp/src/**",
      "packages/react/src/**",
    ],
    why: "apps/docs/scripts/build-registry.ts writes public/registry, which @weiui/cli's build, @weiui/mcp's tests and @wx-dev/ui's build read (each depends on this task in turbo.json). It reads the UI package version, the component docs pages, its own two scripts, MCP's component-facts (and the three files it imports) by relative path, and React's component sources with ts-morph, whose type fallback follows their relative imports: React's whole src. Core's sources and build come in through its dependency on @weiui/core#build.",
  },
  ...Object.fromEntries(
    ["build", "typecheck", "test"].map((task) => [
      `@weiui/docs#${task}`,
      {
        reads: [
          "packages/ui/package.json",
          "packages/mcp/src/**",
          "packages/cli/src/**",
          "packages/scenarios/src/**",
          "packages/elements/scripts/**",
          ...RUNTIMES.map((runtime) => `packages/${runtime}/README.md`),
          "docs/design/agent-readiness.md",
        ],
        why: "the site's build scripts and the MCP route import MCP's, the CLI's and the scenarios' sources by relative path; the API reference reads the runtimes' READMEs and Elements' scripts.",
      },
    ]),
  ),
  [`${UI}#test`]: {
    reads: ["scripts/lib/assembled.mjs", "scripts/lib/scratch-dir.mjs", "LICENSE"],
    why: "scripts/cli-add.test.mjs installs the tarballs with scripts/lib/assembled.mjs; the assembly copies the LICENSE.",
  },
};

/** The steps of `pnpm verify`, in its order, each with what it reads. */
export const CHECKS = [
  {
    name: "lint",
    always: true,
    reads: ["**"],
    why: "Biome lints and formats every file biome.json covers; under a second, so any change runs it whole.",
  },
  {
    name: "check:exemptions",
    always: true,
    scripts: ["scripts/check-exemptions.mjs"],
    reads: ["packages/**", "apps/**", "scripts/**"],
    why: "Counts exemption comments in every source file under packages/, apps/ and scripts/ against scripts/baselines/exemptions.txt; cheap, so any change runs it.",
  },
  {
    name: "check:boundaries",
    always: true,
    scripts: ["scripts/check-package-boundaries.mjs"],
    reads: [
      "packages/core/src/**",
      ...RUNTIMES.flatMap((runtime) => [
        `packages/${runtime}/package.json`,
        `packages/${runtime}/src/**`,
      ]),
      "packages/genui/package.json",
      "packages/genui/src/**",
    ],
    why: "Reads the imports of Core's, the runtimes' and GenUI's sources and the runtimes' manifests; cheap, so any change runs it.",
  },
  { name: "build", turbo: "build" },
  {
    name: "check:package",
    scripts: ["scripts/check-package.mjs"],
    reads: [
      "scripts/baselines/package-files.txt",
      "packages/ui/package.json",
      "packages/core/src/distribution.ts",
    ],
    builtFrom: [UI],
    build: true,
    why: "Reads the tarballs packages/ui assembles from every published package's build (scripts/lib/assembled.mjs), and packages/ui/package.json, Core's src/distribution.ts and the file allow-list directly.",
  },
  {
    name: "check:spec",
    scripts: ["packages/core/scripts/spec.ts"],
    reads: ["packages/core/**", "biome.json"],
    why: "Runs Core's controllers from source as src/spec/samples.ts says and compares with src/spec/*.generated.ts, formatted with Biome.",
  },
  {
    name: "check:generated",
    scripts: [
      "scripts/check-generated.mjs",
      ...RUNTIMES.map((runtime) => `packages/${runtime}/scripts/generate.ts`),
    ],
    reads: [
      "packages/core/src/**",
      ...RUNTIMES.map((runtime) => `packages/${runtime}/**`),
      "biome.json",
    ],
    // Each runtime's generator is its own part: cached on its own inputs, run on its own
    // (`node scripts/check-generated.mjs <runtime>…`). The parts' reads and scripts together are
    // the step's (a test checks it).
    parts: RUNTIMES.map((runtime) => ({
      name: runtime,
      scripts: ["scripts/check-generated.mjs", `packages/${runtime}/scripts/generate.ts`],
      reads: ["packages/core/src/**", `packages/${runtime}/**`, "biome.json"],
    })),
    why: "The four generators (run side by side by scripts/check-generated.mjs) read Core's blueprints, specification and types from source and compare with what each runtime holds (generated files, Elements' README and manifest), formatted with Biome.",
  },
  {
    name: "check:api",
    scripts: ["scripts/check-public-api.mjs"],
    reads: ["scripts/baselines/api/**"],
    builtFrom: [UI],
    build: true,
    why: "Reads every entry point's exported names and their type signatures (the declarations in the packed tarballs, scripts/lib/api-signatures.mjs) and compares with scripts/baselines/api (`<entry>.txt`, `<entry>.sig.txt`).",
  },
  {
    name: "check:consistency",
    scripts: ["scripts/check-api-consistency.mjs"],
    reads: ["packages/core/**", "packages/react/**", "packages/scenarios/src/**"],
    why: "Type-checks Core's controllers and React's exported props from source (React's tsconfig maps @weiui/core and @weiui/scenarios to their sources) and reads Core's generated specification.",
  },
  {
    name: "check:contract",
    scripts: ["scripts/check-css-contract.mjs"],
    reads: [
      "packages/core/src/**",
      "packages/css/src/**",
      ...["Chart", "DataTable", "Editor", "Dialog", "Popover", "Tooltip"].map(
        (name) => `packages/react/src/components/${name}/${name}.tsx`,
      ),
      "apps/docs/src/app/(en)/docs/theming/page.mdx",
      "apps/docs/src/app/(en)/docs/accessibility/page.mdx",
    ],
    why: "Compares the classes and data attributes Core's blueprints, specification and option types write (from source; Core's layer and AI announcer as evidence) with the selectors of packages/css/src; its exception table's evidence files are React's hand-written integrations, three generated React components and two docs pages. Compares packages/css/src/requires.generated.json with what the blueprints render.",
  },
  {
    name: "check:coverage",
    scripts: ["scripts/coverage-interactions.mjs"],
    reads: [
      "packages/core/src/**",
      "packages/scenarios/src/**",
      "packages/react/src/__tests__/behavior/fixtures*.tsx",
      "scripts/baselines/interaction-coverage.txt",
    ],
    why: "Parses Core's generated specification (and Core's type aliases, for an option's values), the scenarios and React's behavior fixtures from source, and compares the requirements no scenario covers with scripts/baselines/interaction-coverage.txt.",
  },
  {
    name: "check:size",
    scripts: ["scripts/check-size.mjs", "scripts/compare-size.mjs"],
    reads: ["scripts/baselines/size.txt", "scripts/lib/size-budgets.mjs"],
    builtFrom: [UI],
    build: true,
    why: "Gzips what each entry point of the packed tarballs pulls in; budgets in scripts/baselines/size.txt.",
  },
  {
    name: "check:treeshake",
    scripts: ["scripts/check-treeshake.mjs"],
    reads: ["scripts/baselines/treeshake.txt"],
    builtFrom: [UI],
    build: true,
    why: "Bundles single-import consumers from the packed tarballs with esbuild; budgets in scripts/baselines/treeshake.txt.",
  },
  { name: "typecheck", turbo: "typecheck" },
  { name: "test", turbo: "test" },
  {
    name: "test:scripts",
    cache: false,
    reads: [
      "scripts/**",
      "turbo.json",
      "packages/*/package.json",
      "apps/*/package.json",
      "packages/elements/README.md",
      "packages/elements/custom-elements.json",
      "packages/elements/scripts/anatomy.generated.ts",
    ],
    why: "node --test over scripts/__tests__: the scripts they import, the workspace manifests and turbo.json (check-changed's tests), Elements' generated README, anatomy and manifest (elements-generated.test.mjs). Not cached: the tests walk the workspace as they please, and the whole run takes seconds.",
  },
  {
    name: "evals:test",
    scripts: ["scripts/vitest-guard.mjs"],
    reads: [
      "evals/**",
      "scripts/lib/vitest-progress-reporter.mjs",
      "scripts/lib/vitest-agent-reporter.mjs",
      "packages/core/src/**",
      "packages/mcp/src/**",
    ],
    // The CLI build depends on docs#build:registry. Site-only edits do not affect the grader.
    builtFrom: [...RUNTIMES.map((runtime) => `@weiui/${runtime}`), "@weiui/mcp", "@weiui/cli"],
    build: true,
    why: "The grader imports Core and MCP sources, reads the runtime packages and docs registry, and runs the built CLI to generate the agent kit.",
  },
  {
    name: "check:parity",
    scripts: ["scripts/check-runtime-parity.mjs"],
    reads: ["packages/core/src/registry-frameworks.generated.ts"],
    builtFrom: ["@weiui/core", ...RUNTIMES.map((runtime) => `@weiui/${runtime}`)],
    build: true,
    why: "Imports Core's built registry and what the four built runtimes export, and compares with registry-frameworks.generated.ts.",
  },
  {
    name: "check:ssr",
    scripts: ["scripts/check-ssr-imports.mjs"],
    reads: ["fixtures/runtimes/**"],
    builtFrom: [UI, "@weiui/core"],
    build: true,
    why: "Imports every subpath of the packed tarballs in Node and renders the fixtures under fixtures/runtimes on the server; reads the package name from Core's built dist/distribution.js.",
  },
  {
    name: "check:fixtures",
    scripts: ["scripts/check-runtime-fixtures.mjs"],
    reads: ["fixtures/runtimes/**"],
    builtFrom: [UI, "@weiui/core", "@weiui/composer-engine"],
    build: true,
    why: "Type-checks and bundles the fixture apps under fixtures/runtimes against the packed tarballs; runs the CLI and the MCP tools from theirs; Composer's part exports 9 designs x 4 runtimes with packages/composer-engine/dist and checks them with vue-tsc and svelte-check; reads the package name from Core's built dist/distribution.js.",
  },
  {
    name: "check:agents",
    scripts: ["scripts/check-agent-readiness.mjs"],
    reads: ["apps/docs/src/i18n/config.ts"],
    builtFrom: ["@weiui/docs"],
    build: true,
    why: "Starts the built docs site (apps/docs/.next, public) and asks it what an agent would.",
  },
  {
    name: "tokens:validate",
    step: "--filter @weiui/tokens validate",
    scripts: ["packages/tokens/scripts/validate.ts"],
    reads: ["packages/tokens/**"],
    builtFrom: ["@weiui/tokens"],
    build: true,
    why: "Checks the contrast of every token pair in packages/tokens/dist/tokens.css (the tokens' build).",
  },
];

/** A part of a step (its own cache entry): `check:generated/vue`. */
export const partName = (check, part) => `${check.name}/${part.name}`;

/** The `pnpm …` arguments of a step as the `verify` script spells it. */
export const stepOf = (check) => check.step ?? check.name;

// ───────────────────────────── globs ─────────────────────────────

const compiled = new Map();
/** `**` any number of directories, `*` and `?` within one. */
export function globToRegExp(glob) {
  if (compiled.has(glob)) return compiled.get(glob);
  let out = "";
  for (let i = 0; i < glob.length; i++) {
    const char = glob[i];
    if (char === "*" && glob[i + 1] === "*") {
      i++;
      if (glob[i + 1] === "/") {
        i++;
        out += "(?:.*/)?";
      } else out += ".*";
    } else if (char === "*") out += "[^/]*";
    else if (char === "?") out += "[^/]";
    else out += char.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  const pattern = new RegExp(`^${out}$`);
  compiled.set(glob, pattern);
  return pattern;
}
export const matchGlob = (file, glob) => globToRegExp(glob).test(file);

// ───────────────────────────── the repository ─────────────────────────────

const readJson = (path) => JSON.parse(readFileSync(join(ROOT, path), "utf8"));

/** The workspace packages: name, directory, scripts, the workspace packages they depend on. */
export function loadWorkspace() {
  const packages = [];
  for (const parent of ["packages", "apps"])
    for (const entry of readdirSync(join(ROOT, parent), { withFileTypes: true })) {
      const dir = `${parent}/${entry.name}`;
      if (!entry.isDirectory() || !existsSync(join(ROOT, dir, "package.json"))) continue;
      const manifest = readJson(`${dir}/package.json`);
      packages.push({ name: manifest.name, dir, scripts: manifest.scripts ?? {}, manifest });
    }
  const names = new Set(packages.map((pkg) => pkg.name));
  for (const pkg of packages) {
    const { dependencies, devDependencies, peerDependencies, optionalDependencies } = pkg.manifest;
    pkg.deps = [
      ...new Set(
        [dependencies, devDependencies, peerDependencies, optionalDependencies].flatMap((group) =>
          Object.keys(group ?? {}).filter((name) => names.has(name) && name !== pkg.name),
        ),
      ),
    ].sort();
    delete pkg.manifest;
  }
  return packages.sort((a, b) => a.name.localeCompare(b.name));
}

const IMPORT = /(?:\bfrom\s*|\bimport\s*\(?\s*)["'](\.{1,2}\/[^"'\n]+)["']/g;
/** `entries` and every file they import by relative path, followed transitively. */
export function scriptClosure(entries) {
  const seen = new Set();
  const isFile = (path) => existsSync(join(ROOT, path)) && statSync(join(ROOT, path)).isFile();
  const visit = (file) => {
    if (seen.has(file) || !isFile(file)) return;
    seen.add(file);
    const text = readFileSync(join(ROOT, file), "utf8");
    for (const [, spec] of text.matchAll(IMPORT)) {
      const base = posix.normalize(posix.join(posix.dirname(file), spec));
      const bare = base.replace(/\.[cm]?jsx?$/, "");
      const found = [
        base,
        ...[".ts", ".tsx", ".mts", ".mjs", ".js"].flatMap((ext) => [bare + ext, base + ext]),
        `${base}/index.ts`,
      ].find((each) => isFile(each) && !OUTPUT.test(each));
      if (found) visit(found);
    }
  };
  for (const entry of entries) visit(entry);
  return [...seen].sort();
}

/** Everything the plan needs from the repository: read once, then `planChecks` is pure. */
export function loadContext() {
  return {
    packages: loadWorkspace(),
    turbo: readJson("turbo.json"),
    verify: readJson("package.json").scripts.verify,
    scriptFiles: Object.fromEntries([
      ...CHECKS.filter((check) => check.scripts).map((check) => [
        check.name,
        scriptClosure(check.scripts),
      ]),
      ...CHECKS.flatMap((check) =>
        (check.parts ?? []).map((part) => [partName(check, part), scriptClosure(part.scripts)]),
      ),
    ]),
  };
}

/** The step names of the `verify` script, as `pnpm <step>` spells them (the gate left out). */
export function verifySteps(verify) {
  return verify
    .split("&&")
    .map((part) => part.trim())
    .filter((part) => !part.startsWith("node scripts/full-run-gate.mjs"))
    .map((part) => part.replace(/^pnpm\s+/, ""));
}

// ───────────────────────────── the plan ─────────────────────────────

/** The globs of a package's turbo task, as repository paths: `{ include, exclude }`. */
export function taskInputs(pkg, task, turbo) {
  const definition = turbo.tasks[`${pkg.name}#${task}`] ?? turbo.tasks[task];
  const inputs = definition?.inputs?.length ? definition.inputs : ["$TURBO_DEFAULT$"];
  const include = [];
  const exclude = [];
  for (const raw of inputs) {
    const negated = raw.startsWith("!");
    const glob = negated ? raw.slice(1) : raw;
    const path =
      glob === "$TURBO_DEFAULT$"
        ? `${pkg.dir}/**`
        : glob.startsWith("$TURBO_ROOT$/")
          ? glob.slice("$TURBO_ROOT$/".length)
          : `${pkg.dir}/${glob}`;
    (negated ? exclude : include).push(path);
  }
  return { include, exclude };
}

/** The tasks a package's task depends on (turbo.json's `dependsOn`): `[package, task]` pairs. */
export function upstreamTasks(pkg, task, turbo) {
  const definition = turbo.tasks[`${pkg.name}#${task}`] ?? turbo.tasks[task];
  return (definition?.dependsOn ?? []).flatMap((dep) => {
    if (dep.startsWith("^")) return pkg.deps.map((name) => [name, dep.slice(1)]);
    if (dep.includes("#")) return [dep.split("#")];
    return [[pkg.name, dep]];
  });
}

const isInput = (file, { include, exclude }) =>
  include.some((glob) => matchGlob(file, glob)) && !exclude.some((glob) => matchGlob(file, glob));

/**
 * The plan for `changed` (repository paths): for every step of `verify`, whether it runs and
 * why — which changed files reach it — or why not. `context` is `loadContext()`'s.
 */
export function planChecks(changed, context, impact, licenses = [], changedBuilds) {
  const { packages, turbo, scriptFiles } = context;
  const byName = new Map(packages.map((pkg) => [pkg.name, pkg]));
  const all = [...new Set(changed)].sort();
  const ignored = all.filter((file) => OUTPUT.test(file));
  const files = all.filter((file) => !OUTPUT.test(file));
  const runtimeInputs = files.filter((file) => !licenses.includes(file));
  const global = files.filter(
    (file) =>
      GLOBAL.includes(file) &&
      (file !== "turbo.json" || !changedBuilds) &&
      (file !== "pnpm-lock.yaml" || !impact || impact.global),
  );
  const resolutions = Object.entries(impact?.paths ?? {});
  const dependencyReason = (reads, dir) => {
    const hit = resolutions.find(
      ([name]) =>
        name === dir ||
        reads.some(
          (glob) => glob.startsWith(`${name}/`) || glob.startsWith(`${name.split("/")[0]}/*`),
        ),
    );
    return hit && `dependency via ${hit[1].join(" → ")}`;
  };

  // turbo tasks: `affected(name, task)` → Map(file → why), empty when not affected.
  const memo = new Map();
  function affected(name, task) {
    const key = `${name}#${task}`;
    if (memo.has(key)) return memo.get(key);
    const reasons = new Map();
    memo.set(key, reasons);
    const pkg = byName.get(name);
    const inputs = taskInputs(pkg, task, turbo);
    if (changedBuilds?.has(key))
      reasons.set("turbo.json", `cache outputs or environment of ${key}`);
    const resolution = dependencyReason(inputs.include, pkg.dir);
    if (resolution) reasons.set("pnpm-lock.yaml", resolution);
    for (const file of runtimeInputs)
      if (global.includes(file))
        reasons.set(file, "changes every task (dependencies, workspace or task graph)");
      else if (isInput(file, inputs))
        reasons.set(
          file,
          file.startsWith(`${pkg.dir}/`)
            ? `a file of ${name}`
            : `read by ${key} (turbo.json input)`,
        );
    // What it depends on, as turbo.json says: `^build` the builds of the packages it depends
    // on, `build` its own build, `<package>#<task>` that task.
    for (const [dep, depTask] of upstreamTasks(pkg, task, turbo)) {
      for (const [file, why] of affected(dep, depTask))
        if (!reasons.has(file))
          reasons.set(
            file,
            dep === name
              ? `changes the ${depTask} of ${name}: ${why}`
              : `via ${dep}${depTask === "build" ? "" : `#${depTask}`}: ${why}`,
          );
    }
    return reasons;
  }
  const steps = [];
  const planned = new Map();
  const has = (pkg, task) => typeof pkg.scripts[task] === "string";
  const reasonList = (map) => [...map].map(([file, why]) => ({ file, why }));

  // The script steps first: the build step builds what they need.
  for (const check of CHECKS) {
    if (check.turbo) continue;
    const reasons = new Map();
    if (check.always) for (const file of files) reasons.set(file, "any change runs it");
    else {
      const reads = [...(check.reads ?? []), ...(scriptFiles?.[check.name] ?? [])];
      const resolution = dependencyReason(reads);
      if (resolution) reasons.set("pnpm-lock.yaml", resolution);
      for (const file of runtimeInputs) {
        if (global.includes(file))
          reasons.set(
            file,
            "changes every step (dependencies, workspace, task graph or TypeScript base)",
          );
        else {
          const glob = reads.find((each) => matchGlob(file, each));
          if (glob) reasons.set(file, `read by it (${glob})`);
        }
      }
      const readsArchiveMetadata = check.name === "check:package" || check.name === "check:size";
      if (readsArchiveMetadata)
        for (const file of licenses)
          reasons.set(file, "license metadata of the assembled packages");
      for (const name of check.builtFrom ?? [])
        for (const [file, why] of affected(name, "build"))
          if (!reasons.has(file)) {
            const textOnly =
              name === UI && /^(LICENSE|packages\/(cli|mcp|ui)\/README\.md)$/.test(file);
            if (!textOnly || readsArchiveMetadata)
              reasons.set(file, `changes the build of ${name} it reads (${why})`);
          }
    }
    planned.set(check.name, reasons);
  }
  const needs = new Map();
  for (const check of CHECKS)
    if (check.build && planned.get(check.name)?.size > 0)
      for (const name of check.builtFrom) needs.set(name, [...(needs.get(name) ?? []), check.name]);

  for (const check of CHECKS) {
    const base = { name: check.name, step: stepOf(check) };
    if (check.turbo) {
      const task = check.turbo;
      const chosen = [];
      const reasons = new Map();
      for (const pkg of packages) {
        if (!has(pkg, task)) continue;
        const why = affected(pkg.name, task);
        const neededBy = task === "build" ? (needs.get(pkg.name) ?? []) : [];
        if (why.size === 0 && neededBy.length === 0) continue;
        chosen.push({
          name: pkg.name,
          because:
            why.size > 0
              ? `${[...why.keys()][0]}${why.size > 1 ? ` (+${why.size - 1})` : ""}: ${[...why.values()][0]}`
              : `needed by ${neededBy.join(", ")} (cached when unchanged)`,
        });
        for (const [file, text] of why) if (!reasons.has(file)) reasons.set(file, text);
      }
      const every = packages.filter((pkg) => has(pkg, task)).length;
      if (chosen.length === 0) {
        steps.push({ ...base, run: false, why: `no change reaches the ${task} of any package` });
        continue;
      }
      const whole = chosen.length === every;
      const filters = whole ? [] : chosen.map((pkg) => `--filter=${pkg.name}`);
      steps.push({
        ...base,
        run: true,
        turbo: task,
        packages: chosen,
        whole,
        argv: [
          "exec",
          "turbo",
          "run",
          task,
          ...(task === "test" ? ["--concurrency=2"] : []),
          ...filters,
        ],
        reasons: reasonList(reasons),
      });
      continue;
    }
    const reasons = planned.get(check.name);
    if (reasons.size === 0) {
      steps.push({
        ...base,
        run: false,
        why: check.builtFrom
          ? `nothing it reads changed, nor the build of ${check.builtFrom.join(", ")}`
          : "nothing it reads changed",
      });
      continue;
    }
    steps.push({
      ...base,
      run: true,
      argv: check.step ? check.step.split(" ") : [check.name],
      needsBuild: Boolean(check.build),
      afterBuild: Boolean(check.builtFrom),
      reasons: reasonList(reasons),
    });
  }

  const running = steps.filter((step) => step.run);
  return {
    version: 1,
    changed: files,
    ignored,
    everything:
      running.length === steps.length && running.every((step) => !step.turbo || step.whole),
    global,
    steps,
    dependencies: impact,
    browserRelevant: browserInputs(runtimeInputs, impact).length > 0,
    docsE2e:
      files.some((file) => file.startsWith("apps/docs/")) ||
      impact?.paths?.["apps/docs"] ||
      impact?.global
        ? {
            planned: true,
            command: "pnpm --filter @weiui/docs test:e2e",
            why: "apps/docs changed. The docs end-to-end tests need the site running, so they are listed, not run: build and start the site, then run the command.",
            files: files.filter((file) => file.startsWith("apps/docs/")),
          }
        : { planned: false, why: "nothing under apps/docs changed" },
  };
}
