# The check pipeline

How the repository's checks are run, what they cost, and what is left to do (`SUBAGENT-PLAN.md`, group G and H-3). Every number below was measured on 2026-12-19 on the owner's Windows machine, with another worktree's `next dev` and a Playwright run going at the same time; single steps vary by a factor of up to two between runs (lint 1.2–9.3 s), so read them as orders of magnitude.

## What `pnpm check:changed` does (G-1, G-2, G-3, local part)

`pnpm check:changed` answers "I changed these files: what do I run before the commit?" and runs it. `--plan --json` gives the answer without running: every step, whether it runs, which changed files reach it (or why not), and for each script step whether it would come from the cache (`cache: "hit" | "miss" | "partly hit" | "after build" | "not cached"`, with the changed inputs of a miss).

- **The table** is `scripts/lib/checks.mjs`: for each of `verify`'s 20 steps, what it reads — globs, its scripts (their imports are followed), the packages whose build output it reads — with a sentence saying why. A test fails when `verify` gains a step the table does not list.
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
- the `GLOBAL` files (root `package.json`, lockfile, workspace, `.npmrc`, `turbo.json`, `tsconfig.base.json`) — dependencies and the task graph;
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

Every read change missed, every unread one hit, and the steps that had to fail failed. Two things the probes found. The tarball checks missed in R4 though nothing they read in the sources changed: `apps/docs/scripts/build-registry.ts` writes `generatedAt: new Date().toISOString()` into `public/registry/index.json`, the docs build reruns the script, and the MCP companion tarball carries the file. So a docs rebuild changes the tarballs and reruns the six tarball checks (about 1.5 minutes): a wasted run, never a false hit. The fix is to drop the timestamp or make it fixed (`apps/docs/scripts`, outside this change). `evals:test` never showed an unread file hitting, because it reads the docs build and every probe that touched docs rebuilt them. Its R0 hit and its misses naming exactly what changed are the evidence.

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

What a warm second run still spends is what cannot be cached: `@wx-dev/ui`'s build (the tarballs, `cache: false`, inside `build`) and its test (inside `test`), 15–20 s each, and the three cheap steps. Between the two blueprint runs there was a third, not counted: `turbo.json` was edited while the first ran, so `check:spec` and `check:generated` were not recorded and missed once more (3 min 4 s), as they must.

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

Not done, and why: formatting a runtime's files in one Biome process instead of one each (the next step: it changes the four generators, `packages/*/scripts/generate.ts`, outside this change; expected to remove most of the 2.3 minutes); regenerating only the components whose blueprint, controller or generator changed and hash-checking the rest (a generator's output for a component depends on shared code — `core-types`, the specification, the generator's helpers — so "which components changed" needs a dependency map per component, and getting it wrong lets a hand edit or a stale file through; with the per-runtime cache, the remaining cost is only paid when Core or a generator changes).

## The registry, and the two holes (G-1)

`apps/docs/scripts/build-registry.ts` writes `apps/docs/public/registry/*.json`. Read from its code, it reads: the component pages `apps/docs/src/app/(en)/docs/components/*/page.mdx` (a `readdirSync` of that directory, then each `page.mdx`), React's component sources `packages/react/src/components/<Name>/{index.ts,<Name>.tsx}` with ts-morph (whose type fallback, `getType()`, follows their imports: React's whole `src` is declared), its own `registry-schema.ts`, MCP's `component-facts.ts` and the three files it imports, Core's blueprints, i18n and ai strings by relative path, and Core's built `@weiui/core/distribution`, `/registry`, `/spec`. Nothing else under `apps/docs/src`.

Three things read what it writes: `@weiui/cli`'s build (`scripts/build-docs.mjs`, which only ran the script when `index.json` was missing — otherwise it bundled whatever registry a past docs build had left), `@weiui/mcp`'s tests (`docs-build`, `http`, `server`: `apps/docs/public/registry`), and `@wx-dev/ui`'s build (the MCP companion package copies it, `packages/ui/assembly.json`). None depended on anything that writes it: `@weiui/docs#build` writes it, and neither the CLI nor MCP depends on the docs site.

Now it is a task of its own, `@weiui/docs#build:registry` (`tsx scripts/build-registry.ts`; inputs: the two scripts, the component pages, the docs `package.json` and `tsconfig.json`, `tsconfig.base.json`, MCP's and React's `src`; `dependsOn: ["@weiui/core#build"]`; outputs `public/registry/**`, so turbo restores it on a hit). `@weiui/cli#build`, `@weiui/mcp#test` and `@wx-dev/ui#build` depend on it, and the docs build depends on it so the two never write the registry at the same time. The cross reads `apps/docs/src/**` that stood in for the registry are gone; a test checks that every file `build-registry.ts` runs is an input of the task or of the build it depends on.

- **Measured** (`check:changed --plan --files …`): `apps/docs/src/app/(en)/composer/Canvas.tsx` — before: build of the CLI, the docs and `@wx-dev/ui`; the tests of the CLI, the docs, MCP and `@wx-dev/ui`; and `check:package`, `check:api`, `check:size`, `check:treeshake`, `check:ssr`, `check:fixtures`. After: the docs build, typecheck and test, `evals:test` and `check:agents`, nothing else. A component page (`…/docs/components/button/page.mdx`) and `build-registry.ts` still reach the CLI, MCP and the tarballs.
- **`@wx-dev/ui` and `@weiui/docs`.** `@wx-dev/ui` declares `@weiui/docs` as a dependency only for that registry (`assembly.json`'s `companions.mcp.extraFiles`; `assemble.mjs` reads nothing else of the docs). Its build now depends on each declared package's build except the docs site, plus `@weiui/docs#build:registry` — no `next build` before the tarballs. The `package.json` dependency stays (removing it changes the lockfile); a test checks that `turbo.json`'s list is the declared dependencies minus the docs site, so a new dependency of `@wx-dev/ui` (for example `@weiui/composer-engine`) fails it until it is added.
- **The docs typecheck.** `apps/docs/tsconfig.json` includes `.next/types/**/*.ts` and the committed `next-env.d.ts` references `.next/types/routes.d.ts`: both are written by `next build`. `@weiui/docs#typecheck` depended only on the other packages' builds, so it checked whatever `.next/types` a past build had left, or failed without one. It now depends on its own build too (`dependsOn: ["^build", "build"]`); in `check:changed` this costs nothing (the docs build is already in the plan whenever the docs typecheck is), and a test keeps it.
- **Left:** `@weiui/docs#build`'s script still runs `build-registry.ts` itself (so `pnpm --filter @weiui/docs build` and `cf:build` work without turbo), rewriting the same files the task wrote; a reader that runs beside the docs build (MCP's tests in `pnpm test`) can meet a file being rewritten. The contents are identical; it was so before this change. Removing it needs the docs build script to read the registry from the task, outside turbo too.

## Composer's reads (registered on the `feat/composer` branch)

- `@weiui/composer-engine#build` reads, without declaring them, `packages/elements/scripts/**` (`scripts/catalog.ts` imports `markup.ts` and the generated anatomy by relative path) and `scripts/baselines/api/**` (the entry points' exported names). Core's blueprints and GenUI's catalog are read from the sources of declared dependencies, so they arrive through `^build`. Tests and the type check read only the package and the builds of what it declares.
- The build does not write back into its own inputs: without `--write`, `catalog.ts` only compares `src/*.generated.ts` with what it derives and fails on drift. Only `catalog:update` (not a turbo task) rewrites them, and the files are committed inputs. The outputs are `dist/**` alone.
- MCP, the CLI and the docs depend on the engine in `package.json`; the docs' four-runtime preview (`scripts/build-composer-previews.mjs`) reaches the runtimes through declared dependencies (`@weiui/vue`, `svelte`, `elements`) and the engine's `dist`, so it has no cross read. `check:fixtures` reads the engine's `dist` (`builtFrom`).

## Not done yet

- **G-0, the comparison**: how the ten reference libraries run these steps. It needs research on the web.
- **G-0, a cold baseline**: one cold and one warm `verify` with a time per step. Needs the owner's full run.
- **`check:generated` formatting**: one Biome process per runtime instead of per file (above).
- **G-1, test files out of the build inputs**: a change to a package's test still rebuilds it and so re-runs the tests of every package that depends on it. Leaving `__tests__` out of `build`'s inputs needs each build checked to read no test file.
- **`@wx-dev/ui`'s build and test are never cached** (about half a minute of every warm run that reaches them).
- **G-4** CI (remote cache, browser cache, sharding, cancelling superseded runs, quarantine list), **G-5** the test runs themselves, **G-6** packaging, **H-3** test output for agents. Not started.
- `check:changed` through MCP (G-2: "an agent can ask"): the `--plan --json` output is the answer; no MCP tool serves it yet.
