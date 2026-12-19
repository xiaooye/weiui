# The check pipeline

How the repository's checks are run, what they cost, and what is left to do (`SUBAGENT-PLAN.md`, group G and H-3).

## Today's cost

Read from the logs of the last complete gate runs (2026-12-18); the steps run one after another, joined by `&&`, so there is no timestamp between steps and only what a tool reports itself is known. "Not measured" means the log does not say.

| Step                                                                                                                | Measured                                                                                      | Source                 |
| ------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------- |
| `lint`                                                                                                              | 0.4 s (3,038 files)                                                                           | Biome's own line       |
| `check:exemptions`, `check:boundaries`                                                                              | not measured (seconds)                                                                        | —                      |
| `build`                                                                                                             | 9.0–10.0 s with 13 of 14 tasks cached; 1 min 9 s – 1 min 17 s with 4–12 cached                | turbo `Time:`          |
| `check:package`, `check:spec`, `check:generated`, `check:api`, `check:consistency`, `check:size`, `check:treeshake` | not measured                                                                                  | —                      |
| `typecheck`                                                                                                         | 0.15 s FULL TURBO (26/26 cached); 2.7–9.2 s with 15–25 of 26 cached                           | turbo `Time:`          |
| `test`                                                                                                              | 9.2 s with 28/29 cached; 1 min 32 s – 2 min 3 s with 16–18 of 28–29 cached                    | turbo `Time:`          |
| `test:scripts`                                                                                                      | 0.1 s                                                                                         | `node --test` duration |
| `evals:test`                                                                                                        | 10.6 s                                                                                        | Vitest duration        |
| `check:parity`, `check:ssr`, `check:fixtures`, `check:agents`, tokens validate                                      | not measured                                                                                  | —                      |
| whole `pnpm verify`                                                                                                 | about 25 minutes (the owner's figure); no cold run on record                                  | —                      |
| full browser run                                                                                                    | 51.8 min for 14,641 tests (14,525 passed, 116 failed), 2026-12-17; the suite now lists 17,844 | Playwright's line      |

No log holds a cold run (every one had part of turbo's cache), so the cold cost of `build`, `typecheck` and `test` is not known. The steps that are not turbo tasks are never cached and run whole every time.

## What `pnpm check:changed` does (G-1, G-2, G-3, local part)

`pnpm check:changed` answers "I changed these files: what do I run before the commit?" and runs it. `--plan --json` gives the answer without running: every step, whether it runs, and which changed files reach it (or why not).

- **The table** is `scripts/lib/checks.mjs`: for each of `verify`'s 20 steps, what it reads — globs, its scripts (their imports are followed), the packages whose build output it reads — with a sentence saying why. A test (`scripts/__tests__/check-changed.test.mjs`) fails when `verify` gains a step the table does not list.
- **build, typecheck, test** run for the affected packages only, as one `turbo run` each with `--filter`. A package is affected when a changed file is one of its task's turbo inputs (read from `turbo.json`, so the plan and the cache agree) or one of the packages it depends on rebuilds. Turbo's own `--filter=...[ref]` sees uncommitted files but not the reads that cross packages without a declared dependency (React's tests read `@weiui/scenarios`' sources, the docs build reads MCP's and the CLI's), so the script computes the list itself.
- **Tiers.** Cheap steps (`lint`, `check:exemptions`, `check:boundaries`) run on any change; the source checks run three at a time; the checks that read build output run after the build, one at a time. The browser tests run from `scripts/browser-affected.mjs`'s plan when it is bounded; a plan of the whole suite, or of more than half of it, is not started without a scope (`--browser-grep`). The docs end-to-end tests are listed, not run: they need the site running.
- **The cache.** `turbo.json` now declares the inputs of `build`, `typecheck` and `test`: the package's files without its `README.md` and `CHANGELOG.md`, the TypeScript base, for `test` the Vitest guard and its reporter, and per package the files it reads in other packages (listed with the reason in `CROSS_READS`; a test keeps the two in agreement). Before, a change to `tsconfig.base.json`, to the Vitest guard or to `@weiui/scenarios` did not invalidate the tasks that read them: turbo replayed a stale result.

## Measured with this change (2026-12-19)

The change touched the root `package.json` and `turbo.json`, so its plan was every step (turbo's whole cache was invalid): the closest thing on record to a cold run.

| Step                                                                                              | First run                                | Second run, right after                                      |
| ------------------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------ |
| `lint`, `check:exemptions`, `check:boundaries`, `check:spec`, `check:consistency`, `test:scripts` | 1–3 s each                               | 1–3 s each                                                   |
| `check:generated` (the four generators)                                                           | 3 min 0 s                                | 4 min 52 s (run beside the other source checks)              |
| `build`                                                                                           | 1 min 29 s, 0 of 14 cached               | 33.6 s, 12 of 14 cached (`@wx-dev/ui#build` is never cached) |
| `typecheck`                                                                                       | 11.7 s, 12 of 26 cached (the builds)     | 1.0 s, 26 of 26, FULL TURBO                                  |
| `test`                                                                                            | 2 min 31 s, 13 of 29 cached (the builds) | 24 s, 28 of 29 cached                                        |
| `check:package`, `check:api`                                                                      | 17 s, 18 s                               | 26 s, 19 s                                                   |
| `check:size`, `check:treeshake`, `check:ssr`, `check:fixtures`                                    | 4 s, 5 s, 5 s, 11 s                      | 5 s, 9 s, 11 s, 19 s                                         |
| `evals:test`, `check:parity`, `check:agents`, tokens validate                                     | 13 s, 2 s, 8 s, 1 s                      | 23 s, 3 s, 12 s, 2 s                                         |
| **whole plan**                                                                                    | **8 min 35 s**                           | **8 min 2 s**                                                |

The second run is barely faster: the turbo steps fall from 4 min 12 s to under a minute, but `check:generated` alone takes 3–5 minutes and the `check:*` steps are not cached. That is where G-1's next step pays.

The cache, checked with `turbo run … --dry=json` against a warm cache (every task a hit but `@wx-dev/ui#build`): a new file in `packages/a11y/src` invalidates 17 tasks — a11y and what depends on it (tokens, MCP, CLI, docs, the UI package's test, browser-tests' typecheck) — and nothing else; a second `turbo run typecheck --filter=@weiui/a11y` then takes 76 ms (FULL TURBO), `test` 101 ms (FULL TURBO, against 11.2 s). A file in `packages/scenarios/src` invalidates the four runtimes, GenUI and the docs (none of which declares the dependency: before, none of them was invalidated). The root `README.md` invalidates nothing; `packages/vue/README.md` only the docs (whose API reference reads it) and the UI package's test. In each case the plan's list of tasks is the list turbo misses.

## Composer's reads (registered on the `feat/composer` branch)

- `@weiui/composer-engine#build` reads, without declaring them, `packages/elements/scripts/**` (`scripts/catalog.ts` imports `markup.ts` and the generated anatomy by relative path) and `scripts/baselines/api/**` (the entry points' exported names). Core's blueprints and GenUI's catalog are read from the sources of declared dependencies, so they arrive through `^build`. Tests and the type check read only the package and the builds of what it declares.
- The build does not write back into its own inputs: without `--write`, `catalog.ts` only compares `src/*.generated.ts` with what it derives and fails on drift. Only `catalog:update` (not a turbo task) rewrites them, and the files are committed inputs. The outputs are `dist/**` alone.
- MCP, the CLI and the docs depend on the engine in `package.json`; the docs' four-runtime preview (`scripts/build-composer-previews.mjs`) reaches the runtimes through declared dependencies (`@weiui/vue`, `svelte`, `elements`) and the engine's `dist`, so it has no cross read. `check:fixtures` reads the engine's `dist` (`builtFrom`).

## Not done yet

- **G-0, the comparison**: how the ten reference libraries (Base UI, MUI, React Aria, Primer, Ant Design, …) run these steps. It needs research on the web; not done.
- **G-0, a cold baseline**: one cold and one warm `verify` with a time per step. Needs the owner's full run.
- **G-1, the checks as turbo tasks**: the `check:*` steps are still scripts, run whole every time. Most read the packed tarball (`@wx-dev/ui#build`, which is not cached); as tasks they need the tarball declared as an input. Their inputs are already written down in `scripts/lib/checks.mjs`.
- **G-1, test files out of the build inputs**: a change to a package's test still rebuilds it and so re-runs the tests of every package that depends on it. Leaving `__tests__` out of `build`'s inputs needs each build checked to read no test file.
- **G-1, two known holes**: `@weiui/mcp`'s tests read `apps/docs/public/registry`, which the docs build writes, without depending on it (the docs sources stand in as inputs); the docs app's `typecheck` includes `.next/types`, an output of its own build.
- **G-4** CI (remote cache, browser cache, sharding, cancelling superseded runs, quarantine list), **G-5** the test runs themselves (node environment for Core, per-file timings, coverage of changed files), **G-6** packaging (incremental `tsc`, size report per PR), **H-3** test output for agents (structured failures, "which tests cover this file"). Not started.
- `check:changed` through MCP (G-2: "an agent can ask"): the `--plan --json` output is the answer; no MCP tool serves it yet.
