# Contributing to WeiUI

## Set up

1. Clone the repository. Node 20.19 or newer; pnpm is pinned in `package.json` (`packageManager`).
2. `pnpm install --frozen-lockfile`
3. `pnpm verify`: everything CI runs, in CI's order (see [CLAUDE.md](CLAUDE.md) for each check and for what to do when a baseline must change on purpose).
4. While working: `pnpm lint:fix` formats and applies the safe lint fixes; `pnpm typecheck` and `pnpm test` run alone. Package-level scripts: `pnpm --filter <package> test`.

Real-browser tests are not in `pnpm verify`: `pnpm build`, then `pnpm test:browser` (Playwright; `pnpm --filter @weiui/browser-tests exec playwright install chromium` the first time). Read [`packages/browser-tests/README.md`](packages/browser-tests/README.md) before changing a scenario or a known-failure entry.

The code is formatted and linted by [Biome](https://biomejs.dev) (`biome.json`); line endings are LF everywhere (`.gitattributes`). A `biome-ignore ... baseline 2026-12-16` comment marks a finding that predates the linter: settle it when you rework that code, and do not add new ones with that reason.

## Where things live

```text
packages/tokens    design tokens and the theme generator
packages/css       the canonical stylesheet
packages/a11y      accessibility utilities
packages/core      framework-neutral behavior, ARIA, anatomy, the component specification and the registry
packages/react     React: unstyled layer (src/headless), styled components, AI components, heavy subpaths
packages/vue|svelte|elements   the other runtimes, native to each framework
packages/scenarios         the behavior scenarios every runtime must pass
packages/browser-tests     those scenarios and audits in real browsers
packages/icons     icon data and generated renderers
packages/cli, mcp  the command line and the MCP server
packages/ui        assembles the published package
apps/docs          the documentation site
evals/             the agent evaluation task set and grader
```

Read [MULTI-RUNTIME-ARCHITECTURE.md](MULTI-RUNTIME-ARCHITECTURE.md) first. The rules, enforced by `pnpm check:boundaries`:

- Core imports no UI framework; React, Vue, Svelte and Elements are peers and never depend on one another.
- New reusable interactive semantics go to Core first. Rendering and lifecycle stay native to the runtime.
- The stable `wui-*` classes and `data-*` anatomy are the contract between CSS, runtimes and tests.
- Do not expose a state-machine library's types as public API.
- The heavy integrations (`/react/editor`, `/react/data-table`, `/react/chart`) are never imported from a root barrel.

## Changing a component

1. **Behavior** is a Core controller, with its tests, and an entry in `packages/core/src/spec/samples.ts`. Then `pnpm spec:update` regenerates the specification, which shows the change in the diff.
2. **The scenario** that describes it (what a user does, found by role and name) goes in `packages/scenarios`, where every runtime that has the component runs it.
3. **Each runtime** binds the controller in its own idiom and has tests for native integration, data attributes, ARIA and events.
4. **The registry** (`@weiui/core/registry`) says which runtimes have it; Composer, the MCP server, the CLI and the docs read it.
5. **The documentation page** is checked against the specification by a test in `apps/docs` (a documented prop that does not exist fails it), and every `tsx` example on the pages is type-checked and rendered by the examples test.

A public name follows the rules in [MIGRATION.md](MIGRATION.md) (`x` / `defaultX` / `onXChange`, `onValueChange`, `side` and `align`, `color`, and so on); `pnpm check:consistency` enforces them. A rename also goes in the codemod table (`packages/mcp/src/migration/renames.ts`). What counts as a breaking change is in [VERSIONING.md](VERSIONING.md).

## Review checklist

- [ ] `pnpm verify` passes; a changed baseline (API, size, spec, exemptions) is meant and shows in the diff.
- [ ] Shared state, ARIA and keyboard behavior has Core tests; the runtime has adapter tests and the scenario passes.
- [ ] 44px targets, focus visibility, keyboard interaction and reduced motion are intact; CSS uses `--wui-*` tokens and logical properties.
- [ ] Nothing reads a browser global at import time, and ids are deterministic (SSR safe).
- [ ] Untrusted content (model output, URLs) is rendered as text, never as HTML.
- [ ] Docs, the registry and the migration notes are updated; a user-visible change has a changeset.

## Changesets

`@wx-dev/ui`, `@wx-dev/ui-cli` and `@wx-dev/ui-mcp` are released on one version line. Add a changeset (`pnpm changeset`) for a change to public behavior or API, naming `@wx-dev/ui`. See [RELEASING.md](RELEASING.md).

## Reporting a security problem

Privately, as in [SECURITY.md](SECURITY.md); not in an issue.
