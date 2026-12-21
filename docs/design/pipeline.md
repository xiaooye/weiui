# The check pipeline

## Querying a checkout

The CLI and the local MCP server both call `filePlan` in `scripts/check-changed.mjs`. Use `node scripts/check-changed.mjs --plan --json --no-browser --files packages/mcp/src/naming-rules.ts` for the local plan. Its cache predictions are additional to selection.

For a read-only development server, launch `node packages/mcp/scripts/plan.mjs --worktree .` from the WeiUI checkout over stdio. It exposes only `plan_checks`. Supply `files`, an array of up to 100 repository-relative file names. The output retains selected steps, reasons, package names, lock impact, ignored outputs, global changes and relevance to browser and documentation checks. Cache probing, browser discovery, writes and command execution are outside this tool. A lock comparison reads Git at a fixed base (HEAD). The caller cannot choose a base or a command. The launcher requires the checkout that owns the running script. With no worktree configured it explains the missing setup. Absolute paths, parent traversal and symlinks are rejected. A removed source file can still be queried.

The published design server has no checkout access. See [the CI comparison and decisions](pipeline-comparison.md) for the available upstream evidence.

## Runtime packaging

Core retains separate ESM files and declaration comments. Its post-emit step compacts only emitted JavaScript, chains TypeScript source maps and preserves pure annotations. Incremental state also depends on the transform and Terser version. MCP builds a single usage entry, lazily imports a syntax compiler when needed and shares declarations with its other entries. This avoids loading documentation renderers to list component parts. The package, size and single-import checks still measure the actual tarballs.

Follow the [P0 pipeline tasks](../milestones/0.1.0/pipeline.md) before the [P1 dependency upgrade](../milestones/0.1.0/dependencies.md) for milestone 1. Follow-up work on browser focus, diagnostics, package size and CI is tracked in the [milestone task sheets](../../ROADMAP.md#里程碑一收尾). The timings below were measured on 2026-12-19 on the owner's Windows machine while another worktree ran `next dev` and Playwright. Individual timings varied substantially.

## What `pnpm check:changed` does (G-1, G-2, G-3, local part)

`pnpm check:changed` answers "I changed these files: what do I run before the commit?" and runs it. `--plan --json` gives the answer without running: every step, whether it runs, which changed files reach it (or why not), and for each script step whether it would come from the cache (`cache: "hit" | "miss" | "partly hit" | "after build" | "not cached"`, with the changed inputs of a miss).

- **Selection.** `scripts/lib/checks.mjs` tracks each step's input globs, script imports, and build dependencies. Root configuration changes select every step. Lockfile changes follow the affected importers and their dependents. Changes to root tools or shared resolution settings, unreadable graphs and unknown bases select every step. Count selected steps separately from cache hits, steps actually run, and skipped work.
- **build, typecheck, test** run for the affected packages only, as one `turbo run` each with `--filter`. A package's task is affected when a changed file is one of its turbo inputs (read from `turbo.json`) or a task it depends on is affected — `dependsOn` is read from `turbo.json` too (`^build`, its own `build`, or `<package>#<task>`), so the plan and turbo's graph agree.
- **Tiers.** Cheap steps (`lint`, `check:exemptions`, `check:boundaries`) run on any change; the source checks run three at a time; the checks that read build output run after the build, one at a time. The browser tests run from `scripts/browser-affected.mjs`'s plan when it is bounded; `--no-browser` leaves them out without even listing them (the listing is a Playwright run). The docs end-to-end tests are listed, not run.
- **turbo's cache** covers build, typecheck and test: `turbo.json` declares their inputs, and per task the files it reads in other packages (`CROSS_READS` in the table; a test keeps the two in agreement).
- **The checks' cache** covers every other step but the three cheap ones and `test:scripts` (next section).

## The cache of the checks (G-1)

A script step that passed on exactly the same inputs is not run again. The line says `cache hit (passed <time>)`; a miss says which inputs changed since the last pass (`cache miss (2 changed: packages/vue/src/Button/Button.ts, (build @weiui/vue))`); `--json` gives each result `cache: "hit" | "miss"`, the key, and for a miss `changedInputs` (the first eight) and `changedCount`. `--no-cache` runs everything. `pnpm verify` does not know about it: the milestone run trusts no cache.

**Where:** `scripts/lib/check-cache.mjs`, called by `scripts/check-changed.mjs`; the passes are stored in `node_modules/.cache/weiui-checks/<step>.json` (ignored by git; the last eight passes per step, each with its key and every input's hash, so a miss can name what changed).

**The key** is a SHA-256 over, and only over, what the table says the step reads:

- every repository file (tracked or untracked, not ignored; never build output) its `reads` globs match, by content;
- its `scripts` and every file they import by relative path (the closure the plan already uses);
- root configuration and the resolved dependencies each step uses, falling back to the entire lockfile when the graph cannot be determined,
- for each package in `builtFrom`: when turbo never caches that build (`cache: false`, which is `@wx-dev/ui`, the tarballs), the content of every file its `outputs` name (`packages/ui/dist/**`); otherwise turbo's hash of `<package>#build`, from one `turbo run build --dry=json` after the build step (the build step has just built or restored exactly those outputs);
- the step's own entry in the table (so a change to what it reads changes the key), a format version, the Node version, platform and architecture, and the environment variables `CI` and `WUI_*`.

**Only a pass is recorded**, and only when the inputs hashed again after the run equal those hashed before it: a file edited while the step ran is not credited (seen in practice: `turbo.json` was edited while `check:spec` and `check:generated` ran, and the next run missed them, "no earlier pass"). A failure is never recorded, so a failing step runs again every time.

**`check:generated` is cached per runtime.** Its table entry has four `parts` (one per generator: Core's sources, that runtime's directory, `biome.json`, the generator); a test checks the parts add up to the step. A Vue change misses only the Vue part, and only the parts that missed run (`node scripts/check-generated.mjs vue`); a part that printed `ok` is recorded even when another failed.

**Why not turbo tasks.** Turbo 2.9 can do it in principle: a root task (`//#check:package`) accepted `packages/ui/dist/**` as an input (3,440 files hashed in a dry run) and `dependsOn: ["@wx-dev/ui#build"]`. It was not chosen because (1) the inputs would be a second copy of the table in `turbo.json` (generated, but then the generator and its test are one more thing); (2) a turbo task's file inputs are hashed when the run starts, and here the inputs are the outputs of a build in the same run (an uncached one), so the hash would rest on turbo's dependency hash, not on the tarballs; hashing after the build needs no such reasoning (not measured: it is an inference from how turbo plans a run); (3) a miss here says which inputs changed, which turbo's dry run does not; (4) the per-runtime parts of `check:generated` would be four more tasks. What turbo would add, the replay of a passing step's log, the checks do not need: a pass prints one line.

**What is not cached, and why.** `lint`, `check:exemptions`, `check:boundaries`: 1–3 s, run on any change (`lint` reads every file). `test:scripts`: 1–3 s, and its tests walk the workspace beyond what can be listed. `build`/`typecheck`/`test` are turbo's; `@wx-dev/ui#build` (about 10–20 s) and `@wx-dev/ui#test` (about 10–20 s) are never cached, by turbo.json's choice: they are what a warm run still spends.

### Each step's inputs, and the probes

The inputs of each cached step are its row in `scripts/lib/checks.mjs` (globs, scripts and their imports, `builtFrom`) plus the global part above. Reading the scripts for this change found four reads the table did not have, now added: `check:package` reads `packages/ui/package.json` and `packages/core/src/distribution.ts` directly; `check:ssr` and `check:fixtures` read Core's built `dist/distribution.js` (`builtFrom` now has `@weiui/core`).

Each probe changed files, ran `check:changed --no-browser --json --files <the files>,package.json` (so that every step is planned and the cache decides), and restored the files. "Hit" means the step came from the cache; "miss" lists the changed inputs it named.

- **R0** nothing changed.
- **R1** a generated file edited by hand (`packages/vue/src/Button/Button.ts`: `"wui-button--ghost"` → `"wui-button--ghostx"`), and a comment added to `evals/src/compare.ts`.
- **R2** a blueprint changed and not regenerated (`packages/core/src/blueprint/components/button.ts`: `"wui-button--xl"` → `"wui-button--xxl"`): Core and everything built on it rebuilt.
- **R4** files only some steps read: `fixtures/runtimes/README.md`, `packages/tokens/README.md`, `apps/docs/src/i18n/config.ts` (the docs site rebuilt), the root `README.md` (read by no cached step).

| Step                                                          | R0  | R1                                                                                          | R2                                              | R4                                                                           |
| ------------------------------------------------------------- | --- | ------------------------------------------------------------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------- |
| `check:spec`                                                  | hit | hit                                                                                         | miss: `button.ts`; passed                       | hit                                                                          |
| `check:consistency`                                           | hit | hit                                                                                         | miss: `button.ts`; passed                       | hit                                                                          |
| `check:generated`                                             | hit | vue miss and **failed** ("edited by hand"); svelte, react, elements hit (not run)           | all four miss and **failed**                    | hit, all four (the failures of R1 and R2 recorded nothing)                   |
| `check:package`, `check:api`, `check:size`, `check:treeshake` | hit | miss: the tarballs, `dist/ui/vue/Button/Button.js` (Vue rebuilt, then the tarballs); passed | miss: five tarball files; passed                | miss: the MCP tarball, `dist/ui-mcp/registry/index.json` (see below); passed |
| `check:ssr`, `check:fixtures`                                 | hit | miss: the tarballs                                                                          | miss: `(build @weiui/core)`, the tarballs       | miss: `fixtures/runtimes/README.md`, the tarballs                            |
| `evals:test`                                                  | hit | miss: `(build @weiui/vue)`, `evals/src/compare.ts`                                          | miss: the builds of the docs, MCP, the runtimes | miss: `(build @weiui/docs)` and others                                       |
| `check:parity`                                                | hit | miss: `(build @weiui/vue)`                                                                  | miss: the builds of Core and the runtimes       | hit                                                                          |
| `check:agents`                                                | hit | hit                                                                                         | miss: `(build @weiui/docs)`                     | miss: `(build @weiui/docs)`, `apps/docs/src/i18n/config.ts`                  |
| `tokens:validate`                                             | hit | miss, no earlier pass (the cache had been emptied for the timings)                          | hit                                             | miss: `packages/tokens/README.md`                                            |

Every read change missed, every unread one hit, and the steps that had to fail failed. Two things the probes found. The tarball checks missed in R4 though nothing they read in the sources changed: `apps/docs/scripts/build-registry.ts` writes `generatedAt: new Date().toISOString()` into `public/registry/index.json`, the docs build reruns the script, and the MCP companion tarball carries the file. So a docs rebuild changed the tarballs and reran the six tarball checks (about 1.5 minutes): a wasted run, never a false hit. Fixed since (step three): `generatedAt` is now `sha256-<16 hex>`, a hash of every file the registry publishes (no reader uses the value as a date: MCP's type declares a string and only its test fixtures set one), so two builds of the same inputs write the same bytes — measured: two `build:registry` runs in a row, all 95 files identical, none rewritten (same modification time). No other build script under `apps/docs/scripts` or `packages/*/scripts` writes the time into what it produces (searched for `new Date(`, `Date.now(`, `toISOString`). `evals:test` never showed an unread file hitting, because it reads the docs build and every probe that touched docs rebuilt them. Its R0 hit and its misses naming exactly what changed are the evidence.

### Two runs in a row

On a clean tree (no file changed; `--files` names the file), turbo's cache warm, the checks' cache emptied before the first run:

| Step                                                      | `--files packages/vue/src/Button/Button.ts`: first | second               | `--files packages/core/src/blueprint/components/button.ts`: first | second             |
| --------------------------------------------------------- | -------------------------------------------------- | -------------------- | ----------------------------------------------------------------- | ------------------ |
| `lint`, `check:exemptions`, `check:boundaries` (uncached) | 2–4 s                                              | 7–8 s (machine load) | 9–12 s (machine load)                                             | 1–2 s              |
| `check:spec`, `check:consistency`                         | not planned                                        | not planned          | 21.9 s, 16.6 s                                                    | 0.1 s, 0.1 s (hit) |
| `check:generated`                                         | 1 min 54 s (four parts)                            | 0.4 s (hit)          | 2 min 21 s                                                        | 0.3 s (hit)        |
| `build`                                                   | 22.3 s, 13/14 from turbo                           | 20.5 s, 13/14        | 11.7 s, 14/15                                                     | 18.2 s, 14/15      |
| `typecheck`                                               | 1.5 s, FULL TURBO                                  | 8.9 s, FULL TURBO    | 4.2 s, 19/20                                                      | 1.6 s, FULL TURBO  |
| `test`                                                    | 17.8 s, 15/16                                      | 20.0 s, 15/16        | 11.8 s, 24/25                                                     | 17.4 s, 24/25      |
| `check:package`, `check:api`                              | 26.4 s, 20.6 s                                     | 0.5 s, 0.2 s (hit)   | 19.5 s, 18.9 s                                                    | 0.3 s, 0.2 s (hit) |
| `check:size`, `check:treeshake`                           | 6.8 s, 5.4 s                                       | 0.2 s, 0.3 s (hit)   | 4.7 s, 5.5 s                                                      | 0.2 s, 0.2 s (hit) |
| `check:ssr`, `check:fixtures`                             | 8.5 s, 18.9 s                                      | 0.3 s, 0.4 s (hit)   | 5.4 s, 10.4 s                                                     | 0.2 s, 0.2 s (hit) |
| `evals:test`, `check:parity`                              | 16.0 s, 2.5 s                                      | 0.5 s, 0 s (hit)     | 14.2 s, 2.1 s                                                     | 0.4 s, 0 s (hit)   |
| `check:agents`                                            | not planned                                        | not planned          | 7.8 s                                                             | 0 s (hit)          |
| **whole run**                                             | **4 min 25 s**                                     | **1 min 5 s**        | **4 min 35 s**                                                    | **41.2 s**         |

In this warm run, `@wx-dev/ui`'s build and test each took 15–20 s. The build explicitly disables caching. The three cheap steps also ran. A third run between the two blueprint measurements was excluded because an edit to `turbo.json` during the first run invalidated the inputs for `check:spec` and `check:generated`, adding 3 min 4 s.

The whole plan (every step, the state of this change): **10 min 58 s** the first time, **26.8 s** the second, every cached step a hit; before this change the second run took 8 min 2 s.

### `check:generated`

`check:generated` runs the four generators with `--check`: each regenerates every component of its runtime from the blueprints in memory, formats each file by piping it through a new Biome process (`biome check --write --stdin-file-path=…`, one process per file), and compares with the file on disk. Measured one after another (`node scripts/check-generated.mjs --serial`):

| runtime  | generated files | time   |
| -------- | --------------- | ------ |
| vue      | 178             | 65.5 s |
| svelte   | 373             | 95.0 s |
| react    | 178             | 40.0 s |
| elements | 180             | 21.4 s |
| **all**  | 909             | 222 s  |

One Biome process on one Svelte file took 152 ms (ten in a row, the machine loaded), so the formatting alone is in the order of 909 × 0.15 s ≈ 2.3 minutes of the 3.7: the biggest single cost, not measured inside the generators.

What changed: the four run side by side (`scripts/check-generated.mjs`, used by `pnpm check:generated` and so by `verify`; each generator is the same full check, so the verdict is unchanged): 166.5 s against 222 s when run alone, 1 min 45 s – 4 min 21 s inside `check:changed` with the machine loaded (Svelte alone grows from 95 to 166 s with the others beside it: they compete for the same cores). Per-runtime caching does more: a change to one runtime reruns one generator, a run with nothing changed none.

**One Biome process per runtime (step three).** `packages/core/scripts/format-files.ts` writes all of a generator's files into a temporary directory at their repository-relative paths, beside a copy of `biome.json` (only the VCS integration off: it decides which files are ignored, not how one is formatted), runs `biome check --write` over it once per pass (Vue and Svelte keep their two passes) and reads them back; the generators queue each file (`FormatQueue.set`) and format the queue once, after which the header and its hash are added as before. `spec:update` / `check:spec` (`packages/core/scripts/spec.ts`, three files, `biome format`) use the same function. What is compared did not change: every generated file, against the file on disk, by name.

| runtime  | before, side by side | after, side by side | after, one after another |
| -------- | -------------------- | ------------------- | ------------------------ |
| vue      | 58.5 s               | 2.2 s               | 2.7 s                    |
| svelte   | 114.8 s              | 2.4 s               | 5.4 s                    |
| react    | 52.7 s               | 29.7 s              | 40.8 s                   |
| elements | 32.0 s               | 2.3 s               | 3.8 s                    |
| **all**  | **114.8 s**          | **29.7 s**          | **52.7 s** (was 222 s)   |

(`pnpm check:generated`, no cache involved, the machine shared with another agent's runs.) What React still spends is its own: it builds one TypeScript program per headless hook (`readHook`, 89 programs). Handing the previous program to the next (`oldProgram`) was tried and measured no faster, so it was left as it was. `check:spec`: 4.8 s before, 4.6 s after.

Checked: each generator run in write mode afterwards wrote nothing (`git status` shows no generated file). Probes, each restored afterwards: a hand edit of one generated file per runtime (`"wui-button--ghost"` → `"wui-button--ghostx"` in Vue's `Button.ts`, Svelte's `Button.svelte`, React's `Button.tsx`, Elements' `button.ts`) failed all four, each naming its file ("was edited by hand"); a blueprint changed without regenerating (`button.ts`: `"wui-button--xl"` → `"wui-button--xxl"`) failed all four, each naming its `Button` file ("is not what its blueprint gives"). `format-files.ts` is in each part's inputs through the imports of the generators (`check:changed --plan` names it: "read by it").

Not done, and why: regenerating only the components whose blueprint, controller or generator changed and hash-checking the rest (a generator's output for a component depends on shared code — `core-types`, the specification, the generator's helpers — so "which components changed" needs a dependency map per component, and getting it wrong lets a hand edit or a stale file through; with the per-runtime cache, the remaining cost is only paid when Core or a generator changes).

## The registry, and the two holes (G-1)

`apps/docs/scripts/build-registry.ts` writes `apps/docs/public/registry/*.json`. Read from its code, it reads: the component pages `apps/docs/src/app/(en)/docs/components/*/page.mdx` (a `readdirSync` of that directory, then each `page.mdx`), React's component sources `packages/react/src/components/<Name>/{index.ts,<Name>.tsx}` with ts-morph (whose type fallback, `getType()`, follows their imports: React's whole `src` is declared), its own `registry-schema.ts`, MCP's `component-facts.ts` and the three files it imports, Core's blueprints, i18n and ai strings by relative path, and Core's built `@weiui/core/distribution`, `/registry`, `/spec`. Nothing else under `apps/docs/src`.

Three things read what it writes: `@weiui/cli`'s build (`scripts/build-docs.mjs`, which only ran the script when `index.json` was missing — otherwise it bundled whatever registry a past docs build had left), `@weiui/mcp`'s tests (`docs-build`, `http`, `server`: `apps/docs/public/registry`), and `@wx-dev/ui`'s build (the MCP companion package copies it, `packages/ui/assembly.json`). None depended on anything that writes it: `@weiui/docs#build` writes it, and neither the CLI nor MCP depends on the docs site.

Now it is a task of its own, `@weiui/docs#build:registry` (`tsx scripts/build-registry.ts`; inputs: the two scripts, the component pages, the docs `package.json` and `tsconfig.json`, `tsconfig.base.json`, MCP's and React's `src`; `dependsOn: ["@weiui/core#build"]`; outputs `public/registry/**`, so turbo restores it on a hit). `@weiui/cli#build`, `@weiui/mcp#test` and `@wx-dev/ui#build` depend on it, and the docs build depends on it so the two never write the registry at the same time. The cross reads `apps/docs/src/**` that stood in for the registry are gone; a test checks that every file `build-registry.ts` runs is an input of the task or of the build it depends on.

- **Measured** (`check:changed --plan --files …`): `apps/docs/src/app/(en)/composer/Canvas.tsx` — before: build of the CLI, the docs and `@wx-dev/ui`; the tests of the CLI, the docs, MCP and `@wx-dev/ui`; and `check:package`, `check:api`, `check:size`, `check:treeshake`, `check:ssr`, `check:fixtures`. After: the docs build, typecheck and test, `evals:test` and `check:agents`, nothing else. A component page (`…/docs/components/button/page.mdx`) and `build-registry.ts` still reach the CLI, MCP and the tarballs.
- **`@wx-dev/ui` and `@weiui/docs`.** `@wx-dev/ui` declares `@weiui/docs` as a dependency only for that registry (`assembly.json`'s `companions.mcp.extraFiles`; `assemble.mjs` reads nothing else of the docs). Its build now depends on each declared package's build except the docs site, plus `@weiui/docs#build:registry` — no `next build` before the tarballs. The `package.json` dependency stays (removing it changes the lockfile); a test checks that `turbo.json`'s list is the declared dependencies minus the docs site, so a new dependency of `@wx-dev/ui` (for example `@weiui/composer-engine`) fails it until it is added.
- **The docs typecheck.** `apps/docs/tsconfig.json` includes `.next/types/**/*.ts` and the committed `next-env.d.ts` references `.next/types/routes.d.ts`: both are written by `next build`. `@weiui/docs#typecheck` depended only on the other packages' builds, so it checked whatever `.next/types` a past build had left, or failed without one. It now depends on its own build too (`dependsOn: ["^build", "build"]`); in `check:changed` this costs nothing (the docs build is already in the plan whenever the docs typecheck is), and a test keeps it.
- **The docs build rewriting the registry.** `@weiui/docs#build`'s script still runs `build-registry.ts` itself (so `pnpm --filter @weiui/docs build` and `cf:build` — `pnpm --filter "@weiui/docs..." run build` and then OpenNext — work without turbo). It rewrote the same files the task had written, and a reader running beside the docs build (MCP's tests in `pnpm test`) could meet a file being rewritten. Since step three each file is written only when its content differs, and then through a temporary file renamed into place: with the content now reproducible, the docs build after the task writes nothing (measured, and kept by a test in `build-registry.test.ts`), and a write that does happen is never seen half done. `cf:build` does the same as before.

## CI (G-4)

Pull requests run the affected checks alongside lint, Linux and Windows builds, package size comparisons and the browser matrix. The build jobs check the assembled archives, contracts, types, generated output, runtime parity and application fixtures. Dependabot uses a separate gate described in [Releasing](../../RELEASING.md).

Each matrix job uses Playwright's built-in sharding through `scripts/playwright-guard.mjs`. Chromium runs eight parts because it also covers touch, zoom and preference variants. Firefox and WebKit run four parts each. All three engines block on failure. The report job requires all 16 blobs before merging them into the `playwright-all-engines` artifact.

[Run 50721502152](https://github.com/xiaooye/weiui/actions/runs/50721502152) split 12,569 Chromium cases into four nearly equal groups. Summing individual case durations gave 102, 184, 99 and 79 worker-minutes. Use the slowest job's elapsed time and the combined case count to evaluate the new split. A shorter job with missing cases is a regression.

CI stores successful Turbo outputs from both main and same-repository PRs. A [PR cache belongs to its merge ref](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching). Later pushes to the same PR can reuse it. Main starts with a cold Turbo build and cannot restore PR caches.

Browser jobs use the [Playwright image](https://playwright.dev/docs/docker) pinned to the workspace version and digest. A PR limited to repository Markdown leaves the browser fixtures untouched. For all other PRs, each browser job looks up a successful report by engine, shard, shard count, OS, architecture and the fingerprint from `scripts/browser-inputs.mjs`. The fingerprint includes the workflow, lockfile, tools, runtime sources, fixtures and expected results. It excludes documentation, the docs application source and scripts, and license fields in workspace package manifests. Packaging, docs and type checks remain independent.

Only exact cache matches qualify. A restored report must match its checksum and is uploaded again for the merged report. The job summary identifies the original run. A rerun executes the shards again. For a merge commit on main, the first attempt may reuse a successful browser report from this repository’s CI run on the PR head. The report must name the exact Git tree now on main. Missing evidence, a changed tree or a failed lookup runs the matrix. Main never executes artifacts from the PR. If a Playwright upgrade changes the installed version, the jobs install matching browsers and withhold new report caches until the image is updated.

On a successful push to main, the release workflow consumes the Linux build's verified archives. Cloudflare Workers Builds deploys the documentation site. The deployment workflow checks the public commit identifier and both language entry points. See [Releasing](../../RELEASING.md) for the version PR and publication steps.

### Original G-4 design before the first hosted run

The following notes record the initial implementation. The current workflows supersede the original job counts, action versions and permissions.

**Not run on GitHub yet.** None of this has run: the first real run is the first push after it lands. What was checked here: every workflow parses (the `yaml` package already in the lockfile, `parseDocument`, no errors), every `pnpm <script>` a workflow runs exists in the package it names, the Node (24) and pnpm (`packageManager: pnpm@10.33.0`, read by `pnpm/action-setup`) of `ci.yml` and `publish.yml` match the repository's, and `actions/cache@v4` is the same major as the `actions/upload-artifact@v4` already used. Whether `actions/cache` v4 is still the newest major was not looked up (no network).

What changed, and why:

- **Cancelling superseded runs.** `ci.yml` already had it (`group: ci-<ref>`, `cancel-in-progress: true`: a new commit on a branch or pull request cancels the run it supersedes; on `main` the newer run checks the newer tree, which holds the older commit). Added the same to `css-foundation.yml` and `dependabot-gate.yml` (a cancelled gate run concludes `cancelled`, so the auto-merge, which waits for `success`, does nothing until the newer run passes). `publish.yml` already has `concurrency: <workflow>-<ref>`, whose `cancel-in-progress` defaults to false: a release in progress is never cancelled. Left as it is.
- **The pnpm store** was already cached (`actions/setup-node`'s `cache: "pnpm"`) in `ci.yml`. `publish.yml` turns it off on purpose (`package-manager-cache: false`: a release installs from the registry); not touched.
- **turbo's local cache** (`.turbo/cache`, `actions/cache`; no remote cache, no account, no token). Key: OS, the hash of `pnpm-lock.yaml` and `turbo.json`, the commit; restored by the prefix without the commit. A push to `main` restores nothing, so `verify` runs every task cold exactly as before, and saves the cache at the end (also after a failure: turbo stores only tasks that passed); a pull request's `verify` and `check:changed` restore the last one saved on `main` (a pull request may read its base branch's caches), and turbo replays only tasks whose inputs hash the same — what `check:changed` does locally. So the run on `main` is as strong as before, and the release workflow's own `verify` (cold, its own runner) is untouched.
- **Next's build cache** (`apps/docs/.next/cache`, restored and saved in `verify`): Next's compiler cache, which changes how fast `next build` is and nothing a check reads.
- **Playwright's browsers** (`~/.cache/ms-playwright`, key: OS, the installed `@playwright/test` version read in the job, the engine). `playwright install --with-deps` still runs: with the browser restored it only installs the system libraries.
- **Sharding the browser tests.** Each engine in four parts (`--shard=<n>/4`, matrix `engine × shard`, 12 jobs instead of 3; Firefox and WebKit stay `continue-on-error`). They still run through `scripts/playwright-guard.mjs` (`pnpm --filter @weiui/browser-tests test:browser …` appends the arguments; the guard passes them to `playwright test`). `--shard` is one of the guard's narrowing flags, so a part is not "a full run" and `full-run-gate.mjs` is not even asked (and CI=true allows it anyway). The parts are independent: the config is `fullyParallel`, and each test compares itself with `packages/browser-tests/known/` (a known failure is a test expected to fail, an audit compares its own entries), so no test needs another part's result; the global teardown only acts when `WUI_RECORD=1`. Each part uploads its own report (`playwright-report-<engine>-<n>`). The unit tests (`pnpm test` in `verify`) and the browser tests were already separate jobs that run side by side.
- **The fast layer of a pull request.** A new job `changed` (pull requests only, not Dependabot's): `pnpm check:changed --base "origin/<target branch>" --no-browser`, with the full history (`fetch-depth: 0`, for the merge base) and turbo's cache from `main`. It reports in minutes for most changes. The full `verify` still runs on every pull request, unchanged, and stays the required check; the browser tests stay in their own job.

What a push to `main` starts, before and after:

| workflow                               | before                                                                                                                                                                         | after                                                                                                                                            |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| CI                                     | `lint`; `verify` (ubuntu, windows); `browser` (chromium, firefox, webkit)                                                                                                      | `lint`; `verify` (ubuntu, windows; now saves turbo's cache); `browser` (each engine in 4 parts, 12 jobs); `changed` skipped (pull requests only) |
| Publish                                | `verify` (`pnpm verify`), then `release` (opens or updates the "version packages" pull request when changesets are pending, publishes only when none are); `preflight` skipped | unchanged                                                                                                                                        |
| CSS Foundation                         | its one job, when the push touches its paths                                                                                                                                   | the same (now cancels a superseded run)                                                                                                          |
| Dependabot Gate, Dependabot Auto Merge | not started by a push                                                                                                                                                          | not started by a push                                                                                                                            |

**Reported, not changed** (F-5 / H-6): every workflow sets `permissions: contents: read` at the top, and `publish.yml` raises it per job (`release`: `contents: write`, `pull-requests: write`, `id-token: write`); `dependabot-auto-merge.yml` sets `pull-requests: read` at the top and merges with the owner's token. No third-party action is pinned to a commit: `actions/*`, `pnpm/action-setup@v6` / `@v4`, `changesets/action@v1` are all by tag. Pinning the third-party ones (`pnpm/action-setup`, `changesets/action`) to a commit hash needs the hashes looked up online. `css-foundation.yml` and `dependabot-gate.yml` still use Node 22 and the `@v4` actions where `ci.yml` uses Node 24 and `@v7`.

## The test runs (G-5, H-3)

### Where the time goes

Each package's `test`, one at a time, through the guard, on 2026-12-19 (the other worktree busy; times vary up to 1.5× between runs). "Phases" is Vitest's last line: transform, setup, import (collect), tests and environment are summed over the workers, so they exceed the wall time.

| package   | files | tests | wall   | phases (transform / setup / import / tests / environment) | slowest files                                                                               | slowest tests                                                    |
| --------- | ----- | ----- | ------ | --------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| core      | 84    | 1251  | 6.2 s  | 19.2 / 0 / 47.7 / 2.4 / 0.6 s                             | `blueprint` 0.5 s, `form-validation` 0.2 s                                                  | blueprint "host names every root prop…" 0.39 s                   |
| scenarios | 1     | 35    | 1.6 s  | 0.1 / 0 / 0.1 / 0.2 / 0.3 s                               | `driver` 0.2 s                                                                              | all ≤ 0.02 s                                                     |
| a11y      | 1     | 6     | 1.4 s  | 0.3 / 0 / 0.3 / 0 / 0 s                                   |                                                                                             |                                                                  |
| tokens    | 9     | 81    | 12.5 s | 0.6 / 0 / 0.9 / 11.1 / 0 s                                | `theme` 11.0 s                                                                              | `createTheme` "meets every enforced…" 9.9 s and 0.9 s            |
| cli       | 6     | 54    | 2.8 s  | 2.6 / 0 / 3.7 / 0.5 / 0 s                                 | `ai-commands`, `agent-kit` 0.2 s                                                            | 0.16 s                                                           |
| vue       | 92    | 798   | 25.2 s | 43.4 / 0 / 118.6 / 64.2 / 104.2 s                         | behavior `Calendar` 8.0 s, `DatePicker` 4.7 s, `ssr/hydration` 1.9 s                        | Calendar scenarios 0.5–0.8 s                                     |
| react     | 216   | 2062  | 50.4 s | 35.5 / 170.3 / 108.8 / 129.3 / 225.3 s                    | behavior `Calendar` 8.2 s, `DatePicker` 5.4 s, `conversation` 4.6 s, `MultiSelect` 3.1 s    | StreamingText "every prefix of a stream" 4.3 s; the rest ≤ 0.8 s |
| svelte    | 90    | 779   | 25.3 s | 52.5 / 0 / 47.8 / 136.0 / 81.4 s                          | behavior `Calendar` 11.3 s, `DatePicker` 7.9 s, then 4.0–4.6 s each                         | each file's first test 3.1–3.6 s (compiling its components)      |
| elements  | 94    | 1368  | 22.2 s | 30.8 / 61.9 / 22.9 / 100.4 / 83.9 s                       | `families/date-picker` 17.1 s, `families/calendar` 12.1 s, `upgrade` 4.5 s                  | DatePicker typing scenarios 3.4–3.6 s (below)                    |
| genui     | 13    | 175   | 7.9 s  | 11.5 / 0 / 18.6 / 7.6 / 1.7 s                             | `stream` 5.7 s                                                                              | "valid tree after every character" 0.4–1.2 s                     |
| mcp       | 13    | 148   | 2.3 s  | 3.2 / 0 / 4.7 / 0.6 / 0 s                                 | `server` 0.3 s                                                                              | 0.11 s                                                           |
| docs      | 51    | 340   | 29.4 s | 40.1 / 16.9 / 51.3 / 126.6 / 30.8 s                       | `build-registry` 15.6 s, `build-llms-txt` 14.1 s, `docs-usage` 13.9 s, `doc-examples` 9.9 s | the build scripts run for real: 13.5–13.9 s each                 |

### Elements' DatePicker, typed key by key

The three scenarios that type a date (`pickers-date-picker.ts`: 10 Backspaces, 10 characters, Enter) took 3.4–3.6 s in Elements against 0.35–0.70 s in React, Vue and Svelte. A CPU profile of the worker (an inspector session started from a setup file) put 31 % in jsdom's generated wrappers and 13 % in its attribute helpers (`asciiLowercase` alone 772 ms of 7 s), 19 % in the Elements runtime, 6 % in Core's calendar (`getMonthLabel`, `weekdayNames`): attribute reads and writes of a whole month's grid, many times. Counting `State.u` per element: one test rendered the date picker 108 times and its nested `<wui-calendar>` 236 times (2.26 s of the 2.48 s), 226 of them from `nest` handing the calendar its props. The date picker's render gives the calendar a new `onRangeChange` closure every time, and `nest` compared by identity, so every render of the picker (five per key: each listener's update, the store) set a "new" prop on the calendar and re-rendered its 42 days.

The fix is in the runtime library (`packages/elements/src/runtime/nest.ts`; no generated file changes): a handler prop (`on…`, a function) is given to the nested element as one function for its whole life that calls the latest closure, and any other prop is set only when it differs by `same` (a new `Date` of the same day is the same). Calendar renders per test 236 → 11; the three tests 2.48 / 2.44 / 2.78 s → 0.43 / 0.48 / 0.47 s alone, 0.9–1.2 s inside the whole run; `families/date-picker.test.ts` 17.1 → 8.1 s; Elements 94 files, 1368 tests, all passing, before and after. Elements' `testTimeout` of 20 s, added for these tests, is gone (default 5 s; the slowest Elements test is now 1.2 s in a full run). What is left: the date picker itself still renders about five times per key, each listener's `after` updating the element even when nothing changed; the generator could also hand the calendar a stable handler instead of a new closure (`packages/elements/scripts/generate.ts`, not changed here).

### Faster runs

Each candidate, the five biggest packages one after another, two runs each (wall time, seconds):

| package  | forks (the default) | threads    | vmThreads    | forks, `maxWorkers=50%` | `--no-isolate`                                 |
| -------- | ------------------- | ---------- | ------------ | ----------------------- | ---------------------------------------------- |
| core     | 6.5, 7.1            | 4.2, 4.1   | 5.0          | 7.3                     | 1 and 16 tests fail (forks); 4 and 3 (threads) |
| vue      | 20.1, 20.4          | 18.0, 20.0 | 1 test fails | 33.8                    |                                                |
| react    | 43.1, 47.8          | 37.9, 41.2 |              |                         |                                                |
| svelte   | 23.0, 25.0          | 18.3, 20.4 |              |                         |                                                |
| elements | 20.4, 21.7          | 17.9, 19.9 |              |                         |                                                |

- **Taken: `pool: "threads"`** in Core, Vue, React, Svelte and Elements (8–40 % faster, every test passing in each run). Not measured, so unchanged: tokens, cli, a11y, scenarios, genui, mcp, docs.
- **Rejected:** `vmThreads` (a Vue test fails), `isolate: false` (tests share state and fail), fewer workers (slower).
- **Node instead of jsdom for Core:** already so — Core had no config, so Node; one file (`inspect.test.ts`) asks for jsdom; its environment phase is 0.6 s of the run. Core now has a `vitest.config.ts` that says so, and `scripts/__tests__/test-environments.test.mjs` checks every test file that runs in Node (Core's, the Node packages', the files marked `@vitest-environment node`, Svelte's `*.ssr.test.ts`, the docs scripts) reads no DOM global (TypeScript's parser: a value read of `document`, `window`, `HTMLElement`…; a fake of the file's own, a type, a member, `typeof x`, `vi.stubGlobal` are not reads).
- **Svelte's compile cache:** `experimental.fsModuleCache` keeps each transformed module on disk (`node_modules/.experimental-vitest-cache`, keyed by the source, the config file's text, the plugins and the lockfile). Alternating runs, the machine equally busy: without 43.9 / 32.6 / 31.2 s, with 28.7 / 21.6 / 21.2 s (transform 64–124 s summed → 13–16 s). Taken for Svelte; the other packages transform 20–45 s summed and may gain the same (not measured).
- **The allowances made under load:** Elements' 20 s is gone (above). Svelte's 20 s stays: a file's first test, compiling, takes 3.1–3.6 s alone on a cold cache (CI is always cold). React's 30 s for StreamingText's "every prefix" stays: 4.3 s alone. The root `test`'s `--concurrency=2` is not measured (it needs `turbo run test` with its builds, uncached).

### What an agent reads (H-3)

Outside CI, with no `--reporter` and no `WUI_TEST_OUTPUT=human`, the guard prints `scripts/lib/vitest-agent-reporter.mjs`'s result instead of Vitest's: a passing run is one line,

```text
{"guard":"vitest","result":"passed","package":"@weiui/core","files":84,"tests":1251,"seconds":4.9,"slowest":["src/__tests__/blueprint.test.ts 0.7s","src/__tests__/inspect.test.ts 0.2s","src/__tests__/form-validation.test.ts 0.2s"]}
```

and a failing one prints one JSON line per failure (on stderr), then that line with `"result":"failed","failed":N`. A failure has `package`, `file`, `test`, `scenario` (`Component/id`: each runtime's harness tags the test with `tagScenario`), `component`, `message` (the first line, 500 characters at most: a scenario's message carries the accessibility tree), `expected` / `actual` (300 characters), `at` (`file:line`: the test file's frame, else the scenario's, else the first of the repository's own), `spec` and `facts` (the specification entry and Core's facts, when the scenario is registered there) and `rerun` (`cd packages/elements && node ../../scripts/vitest-guard.mjs <file> -t "<the test's name>"`). `--json-out=<file>` writes all of it, with every file's time, in any mode. CI is unchanged (Vitest's default reporter).

A run that exits non-zero before any test (a `globalSetup` that throws, a config that does not load, an option Vitest does not know) used to print `"result":"passed","files":0`: the reporter's line is now held until the exit code is known (`agent-state.json` in the guard's scratch directory), and such a run prints `{"guard":"vitest","result":"failed","phase":"setup","exit":1,"reason":…,"stderr":[the last lines],"rerun":…}` on stderr (`phase` is `run` when files had run). A filter that matches no file and exits 0 stays `passed`, with `"note":"no test file ran"`.

Output of all twelve packages' runs, all passing: **1173 lines, 88.5 kB** with Vitest's default reporter; **18 lines, 3.4 kB** now (12 summary lines; the other six are Node's `localStorage` warning, printed before too).

### Size budgets: all, or only the lines over

`pnpm size:update` rewrites every budget of `scripts/baselines/size.txt` (and of `treeshake.txt`) to today's size plus 5% (plus 3% for the tree-shaking ones), including the lines that were within their budget. `pnpm size:raise` (`check-size.mjs --write --raise`, then the same flag of `check-treeshake.mjs`) changes only the lines over their budget, by the same rule, keeps every other line and the order, adds new entry points, removes gone ones, and prints each change (`old → new B (measured N B)`); the logic is `scripts/lib/size-budgets.mjs`.

### Which tests cover a file

`pnpm test:for <file…>` (`scripts/test-for.mjs`; `--json`, `--run`, `--all`) reads the import graph of `scripts/browser-affected.mjs` over every package's `src` and `scripts` (0.7 s) and answers, per test file, why: **tests** (imports it, or is about its component), **loads** (the rest of the static closure, with the chain of imports), **evaluates** (reached only through an index it takes other names from: only an error at the file's top level reaches it). A scenario file is tested by its components' behavior tests only (each runtime's harness picks them). Against `vitest related` (Vitest's own module graph, asked through its Node API without running anything), per package:

| file                                                       | package  | `vitest related` | `test:for` tests / loads / evaluates | missed by `test:for` |
| ---------------------------------------------------------- | -------- | ---------------- | ------------------------------------ | -------------------- |
| `packages/core/src/controllers/date-picker.ts`             | core     | 50               | 1 / 1 / 48                           | none                 |
| same                                                       | react    | 205              | 3 / 85 / 117                         | none                 |
| `packages/vue/src/DatePicker/DatePicker.ts` (generated)    | vue      | 91               | 1 / 87 / 3                           | none                 |
| `packages/scenarios/src/components/pickers-date-picker.ts` | elements | 93               | 1 / 16 / 76                          | none                 |
| same                                                       | svelte   | 84               | 1 / 1 / 82                           | none                 |

Vitest's answer is right but is per package and almost the whole package each time (every test loads Core's index); `test:for` gives the same set across all packages, split by how close each is, and `--run` runs only the first tier.

### Left

- The date picker's five renders per key, and the generator's stable handler (above).
- `pool: "threads"` and the compile cache for the packages not measured; `--concurrency` of the root `test`.
- Coverage only for the changed files (G-5's last item): not done.
- The failure record does not carry the accessibility tree as a structure (it is in the message's first 500 characters).

## Interaction coverage (H-4)

`pnpm check:coverage` (after `check:contract`) holds the interactions the specification derives for each component against the scenarios that exercise them; the derivation, the judgement, the numbers and the gate are in `interaction-coverage.md`. It is a cached source step: its row in `scripts/lib/checks.mjs` reads `packages/core/src/**`, `packages/scenarios/src/**`, React's behavior `fixtures*.tsx` and its baseline (its scripts through `scripts`). Probes (`check:changed --plan --json --files <file>,package.json`, after a recorded pass): this page edited, a file it does not read: `hit`; one `t.press("Escape")` deleted from `packages/scenarios/src/components/ai-activity.ts`: `miss` naming that file, and the run fails naming `Citations / keyboard / marker: Escape`; the press put back: `hit` again. Alone it takes 0.4–2.5 s (10 s once, on a loaded machine).

## Composer's reads (registered on the `feat/composer` branch)

- `@weiui/composer-engine#build` reads, without declaring them, `packages/elements/scripts/**` (`scripts/catalog.ts` imports `markup.ts` and the generated anatomy by relative path) and `scripts/baselines/api/**` (the entry points' exported names). Core's blueprints and GenUI's catalog are read from the sources of declared dependencies, so they arrive through `^build`. Tests and the type check read only the package and the builds of what it declares.
- The build does not write back into its own inputs: without `--write`, `catalog.ts` only compares `src/*.generated.ts` with what it derives and fails on drift. Only `catalog:update` (not a turbo task) rewrites them, and the files are committed inputs. The outputs are `dist/**` alone.
- MCP, the CLI and the docs depend on the engine in `package.json`; the docs' four-runtime preview (`scripts/build-composer-previews.mjs`) reaches the runtimes through declared dependencies (`@weiui/vue`, `svelte`, `elements`) and the engine's `dist`, so it has no cross read. `check:fixtures` reads the engine's `dist` (`builtFrom`).

## Not done yet

- **G-0 comparison.** Five of ten library names are traceable. The remaining five require the original table.
- **G-0, baseline.** Collect per-step timings from comparable scoped runs as cold and warm observations become available. Mark missing measurements explicitly. Keep caches intact and reserve the single owner-authorized full run for the frozen candidate.
- **G-1.** The incremental compilers exclude files they never emit. See the P0 sheet for the affected packages and the remaining custom builds.
- **Assembly.** The UI task runs every time. Archives with matching input and output digests can be reused.
- **G-4, what is left**: a remote turbo cache (needs an account and a token: not wanted), retries only for registered flaky tests with a quarantine list, and everything in "CI" above that needs a first real run. **G-6** packaging: not started here. **G-5** and **H-3**: "The test runs" above, with what is left of them.
- **G-2.** See [Querying a checkout](#querying-a-checkout) for the local MCP tool.
