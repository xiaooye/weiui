# CLAUDE.md

## Engineering behavior

Use the smallest correct change, preserve unrelated code, state concrete verification criteria, and keep edits traceable to the requested task. Do not hide unresolved failures behind cleanup or compatibility shims.

## Working from the plan

For either milestone, read `SUBAGENT-PLAN.md`, the milestone section of `ROADMAP.md` and the current task sheet it links. Use history only for targeted lookups. Update the plan before deviating from it. Record task status and evidence in the sheet, the next ID in the execution plan, and phase conclusions in the roadmap. Mark completion only after verification and commit.

Runtime components are not written by hand. A component's rendering knowledge lives in its Core blueprint (`packages/core/src/blueprint`, design in `docs/design/blueprints.md`); Vue, Svelte, Elements and React's styled layer are generated from it. Change the controller and the blueprint, then regenerate. A hand-written component exists only if it is on the recorded exception list, which may only shrink.

Before proposing or briefing any piece of work, check it against the goals at the top of `ROADMAP.md` and write the answers into the proposal: what an agent as the user of this thing needs (machine-readable output, something to query, a way to verify its own work, few tokens); whether it is cached, affected-only, tiered and measured; whether it derives from the specification or a blueprint rather than being hand-written. Matching what other libraries do is not enough.

No work is handed over with a "later" list: finish it, or state exactly what blocks it.

## WeiUI architecture

WeiUI is a multi-runtime design system. The dependency model is:

```text
Tokens ─► CSS
A11y  ─► Core ─► React
              ├─► Vue
              ├─► Svelte
              └─► Elements
```

### Hard rules

- `@weiui/core` is framework-neutral. No React/ReactDOM/Vue/Svelte imports.
- Official runtime packages are peers and may not depend on one another.
- Share semantics, state, accessibility and anatomy; keep rendering/lifecycle native.
- `@weiui/css` is the canonical visual contract. State is expressed with WeiUI-owned data attributes where practical.
- `@weiui/react/headless` (`packages/react/src/headless`) is React's unstyled layer: Core's semantics bound to React, no styles. Styled components build on it; generic behavior belongs in Core, not there.
- React Editor/DataTable/Chart stay isolated ecosystem integrations on explicit subpaths.
- Core/public runtimes must be SSR/import safe: no import-time browser globals, DOM measurement or random/time-based IDs.
- Web Components use the `wui-` prefix, explicit duplicate-safe registration, scalar attributes and properties for complex values. They are a distribution target, not the canonical implementation model.
- `@weiui/icons` root is framework-neutral; framework renderers are generated subpaths.
- `@weiui/core/registry` owns portability/anatomy/runtime support truth. Composer/MCP/CLI consume it.

### CSS/accessibility

Use logical properties and `--wui-*` tokens. Preserve focus visibility, reduced-motion handling, WAI-ARIA keyboard behavior and 44×44px interactive targets. Avoid gratuitous visual redesign during architecture work.

### Testing

Core behavior tests run once. Adapter tests verify native integration/data/ARIA/events. Cross-runtime tests verify semantic parity, not byte-identical DOM. Keep visual regression focused on the canonical product runtime plus targeted smoke tests.

Every Vitest run goes through `scripts/vitest-guard.mjs` (each package's `test` script does; for single files run `node ../../scripts/vitest-guard.mjs <files>` from the package directory, never `vitest run` directly). It ends the whole process tree when nothing finishes for `--stall` seconds or the run exceeds `--limit`, prints one JSON line naming the files that were running, and exits 124: a synchronous endless loop is beyond Vitest's own timeouts. Exit 124 means a file loops — fix that file; do not rerun and do not raise the limits. Scratch or debug test files do not stay in `src`. Outside CI the guard prints what an agent reads: one line for a run that passes, one JSON line per failure with its scenario id, `file:line`, expected / actual, specification entry and the command that reruns it (`WUI_TEST_OUTPUT=human` or any `--reporter` for Vitest's own output; `--json-out=<file>` writes the result). `pnpm test:for <file…>` answers which test files cover a source file and why (`--json`; `--run` runs only those); `check:changed` answers which packages and steps. `pnpm coverage:interactions --component <Name> --missing` answers which interactions of a component no scenario covers yet (`--json`: each with its specification line and a suggested scenario id; `docs/design/interaction-coverage.md`).

Browser tests (`packages/browser-tests`, 52 minutes in full): while fixing a component run `pnpm test:browser:affected` — it runs only the projects, runtimes and fixtures the changed files can affect; `pnpm test:browser:plan --json` prints that plan, with the reason for each file, without running (`--base <ref>`, `--files a,b`, `--port`; see the package's README). The full `pnpm test:browser` runs once, when a milestone closes and before a push to `main` — not before each commit.

Every Playwright run goes through `scripts/playwright-guard.mjs`: `test:browser` (browser-tests), `test:e2e` / `test:visual` / `test:a11y` (docs) and every run and `--list` of `scripts/browser-affected.mjs` do. Never run `playwright test` (or `pnpm exec playwright test`) directly. One spec or one project, from the package directory: `cd packages/browser-tests && node ../../scripts/playwright-guard.mjs tests/placement.spec.ts --project=chromium -g "react "`, or `pnpm --filter @weiui/browser-tests test:browser --project=chromium -g "react Dialog/"`; in the docs app `cd apps/docs && node ../../scripts/playwright-guard.mjs e2e/smoke.spec.ts`, or `pnpm --filter @weiui/docs test:e2e e2e/smoke.spec.ts`. The guard keeps Playwright's exit code and output (the config's reporters stay; `--reporter=` works as usual). It ends the whole process tree when nothing moves for `--stall` seconds (default 300: no test begins or ends) or the run exceeds `--limit` (default 18000; `--list` 600), prints one JSON line on stderr (`phase`, `projects`, the tests `running`, `finished`) and exits 124; after every run, and through a detached sentinel even when the guard itself is killed, it ends by PID every process the run started (`--log=<file>` lists them). Exit 124 means the runner, the web server, a hook or a teardown hangs — Playwright ends a slow test itself: read `phase` and `running`, run just those with `-g … --stall=60`, and fix the cause; do not rerun as it was and do not raise the limits.

### Required checks

**When to run what (the owner's rule, 2026-12-19).** Before a commit, run `pnpm check:changed`: it runs what the change can affect and nothing else — each of `verify`'s steps judged against the changed files (the table of what each step reads is `scripts/lib/checks.mjs`; build, typecheck and test only for the affected packages, from turbo's cache when unchanged; every other check except the three cheap ones from its own cache when nothing it reads changed — the line says `cache hit`, a miss names the changed inputs, a failure is never cached, `--no-cache` reruns them), then the bounded browser plan of `pnpm test:browser:affected`. `pnpm check:changed --plan --json` answers "what would run, and why" without running (`--base <ref>`, `--files a,b`; `--bail`, `--no-browser`, `--browser-grep <re>`). It never starts the full browser run: a plan of the whole suite (or more than half of it) needs a scope; the docs end-to-end tests are listed, not run (they need the site running). That is minutes, not the hour and a half the whole gate takes. The whole `pnpm verify` and the full `pnpm test:browser` run **once**: when a milestone closes, before the push to `main`. Do not run either before every commit, and do not ask a subagent to. Say in the report what `check:changed` ran and what it did not (its summary table). `scripts/full-run-gate.mjs` guards this rule: in an agent environment (outside CI) `pnpm verify` and an unscoped `pnpm test:browser` are refused with exit code 3. The release `WUI_FULL_RUN=owner` is only for when the repository owner has explicitly asked, in the conversation, for the full run; never set it yourself.

```bash
pnpm install --frozen-lockfile
pnpm verify
```

`pnpm verify` is everything CI runs, in CI's order: `lint` (Biome: lint, format, import order — warnings fail), `check:exemptions` (lint and type-check exemptions only go down), `check:boundaries`, `build`, `check:package` (the packed tarball holds exactly the files listed in `scripts/baselines/package-files.txt`), `check:spec` (the component specification `packages/core/src/spec/*.generated.ts` matches what Core's controllers do when called as `src/spec/samples.ts` says; every controller needs a sample), `check:generated` (every generated runtime component is what its blueprint in `packages/core/src/blueprint` gives, and none was edited by hand), `check:api` (every entry point's exported names and their type signatures — each member's type, optionality, a callback's parameters — match the snapshots in `scripts/baselines/api`), `check:consistency` (every public prop and option follows the naming rules), `check:contract` (every class and `data-*` attribute a blueprint or Core writes has its selector in `packages/css/src`, and every component selector there has a writer or a reasoned entry in the script's exception table), `check:coverage` (every interaction the specification derives for a component — key, state value, option value, method, callback, accessibility contract — that no scenario is known to cover is listed in `scripts/baselines/interaction-coverage.txt`: a new one fails, a newly covered one must be recorded with `pnpm coverage:update`), `check:size` (every entry point within its budget in `scripts/baselines/size.txt`), `check:treeshake` (single-import consumer bundles, built from the packed tarball, within the budgets in `scripts/baselines/treeshake.txt`), `typecheck` (every TypeScript package and the docs app), `test`, `test:scripts` (the repository scripts' own tests, `scripts/__tests__`), `evals:test` (the evaluation grader's own self-test; it calls no model), `check:parity`, `check:ssr`, `check:fixtures`, `check:agents` (the built docs site serves what `docs/design/agent-readiness.md` lists for agents), the token contrast validation. `pnpm lint:fix` applies the safe fixes and formats. A meant change to the public API or to a size goes in with `pnpm api:update` / `pnpm size:update` (every size budget rewritten; `pnpm size:raise` raises only the ones over their line), a change to a controller's parts, options or methods with `pnpm spec:update`, so it shows in the diff.

A `biome-ignore … baseline 2026-12-16` comment marks a finding that was in the code before the linter was: it is a debt, not a precedent. Settle it when you rework that code, and never add a new one with that reason.

See `MULTI-RUNTIME-ARCHITECTURE.md`, `VERSIONING.md` and `MIGRATION.md`.

## Windows development drive

If `../versions.json` exists, read `../AGENTS.md` and `../../AGENTS.md` first. Use the shared pnpm version and store with this workspace's lockfile. Keep the TypeScript and Vite compatibility pins in the parent version file. Let transitive versions follow their upstream constraints.

Use the current checkout unless the user requests isolation. After merging, check for unique files and active processes before removing your temporary worktree. Clean up your own logs and scratch files.
