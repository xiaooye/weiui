# CLAUDE.md

## Engineering behavior

Use the smallest correct change, preserve unrelated code, state concrete verification criteria, and keep edits traceable to the requested task. Do not hide unresolved failures behind cleanup or compatibility shims.

## Working from the plan

`SUBAGENT-PLAN.md` (its first section) holds the current state, the order of the remaining work and the run rules; `ROADMAP.md` holds the goals. Read both before starting work, do what they say, and when the work or the approach differs from them, change the file first. Update "现在的状态" and the matching `ROADMAP.md` entries when a piece of work lands, in the same step, from what the repository shows: `[~]` written but not yet verified and committed, `[x]` verified and committed. No entry is left unverified.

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

Every Vitest run goes through `scripts/vitest-guard.mjs` (each package's `test` script does; for single files run `node ../../scripts/vitest-guard.mjs <files>` from the package directory, never `vitest run` directly). It ends the whole process tree when nothing finishes for `--stall` seconds or the run exceeds `--limit`, prints one JSON line naming the files that were running, and exits 124: a synchronous endless loop is beyond Vitest's own timeouts. Exit 124 means a file loops — fix that file; do not rerun and do not raise the limits. Scratch or debug test files do not stay in `src`.

Browser tests (`packages/browser-tests`, 52 minutes in full): while fixing a component run `pnpm test:browser:affected` — it runs only the projects, runtimes and fixtures the changed files can affect; `pnpm test:browser:plan --json` prints that plan, with the reason for each file, without running (`--base <ref>`, `--files a,b`, `--port`; see the package's README). The full `pnpm test:browser` runs once, when a milestone closes and before a push to `main` — not before each commit.

### Required checks

**When to run what (the owner's rule, 2026-12-19).** Before a commit, run only what the change can affect: `pnpm lint`, `pnpm check:exemptions`, the `typecheck` and tests of the packages you changed, the checks that read what you changed (`check:generated` and `check:spec` after a blueprint, generator or controller; `check:api`, `check:size`, `check:treeshake` after an export or a dependency; `check:parity`, `check:ssr`, `check:fixtures` after a runtime), and `pnpm test:browser:affected` (it includes the touch project). That is minutes, not the hour and a half the whole gate takes. The whole `pnpm verify` and the full `pnpm test:browser` run **once**: when a milestone closes, before the push to `main`. Do not run either before every commit, and do not ask a subagent to. Say in the report which checks ran and which did not.

```bash
pnpm install --frozen-lockfile
pnpm verify
```

`pnpm verify` is everything CI runs, in CI's order: `lint` (Biome: lint, format, import order — warnings fail), `check:exemptions` (lint and type-check exemptions only go down), `check:boundaries`, `build`, `check:package` (the packed tarball holds exactly the files listed in `scripts/baselines/package-files.txt`), `check:spec` (the component specification `packages/core/src/spec/*.generated.ts` matches what Core's controllers do when called as `src/spec/samples.ts` says; every controller needs a sample), `check:generated` (every generated runtime component is what its blueprint in `packages/core/src/blueprint` gives, and none was edited by hand), `check:api` (every entry point's exported names match the snapshots in `scripts/baselines/api`), `check:consistency` (every public prop and option follows the naming rules), `check:size` (every entry point within its budget in `scripts/baselines/size.txt`), `check:treeshake` (single-import consumer bundles, built from the packed tarball, within the budgets in `scripts/baselines/treeshake.txt`), `typecheck` (every TypeScript package and the docs app), `test`, `test:scripts` (the repository scripts' own tests, `scripts/__tests__`), `evals:test` (the evaluation grader's own self-test; it calls no model), `check:parity`, `check:ssr`, `check:fixtures`, `check:agents` (the built docs site serves what `docs/design/agent-readiness.md` lists for agents), the token contrast validation. `pnpm lint:fix` applies the safe fixes and formats. A meant change to the public API or to a size goes in with `pnpm api:update` / `pnpm size:update`, a change to a controller's parts, options or methods with `pnpm spec:update`, so it shows in the diff.

A `biome-ignore … baseline 2026-12-16` comment marks a finding that was in the code before the linter was: it is a debt, not a precedent. Settle it when you rework that code, and never add a new one with that reason.

See `MULTI-RUNTIME-ARCHITECTURE.md`, `VERSIONING.md` and `MIGRATION.md`.
