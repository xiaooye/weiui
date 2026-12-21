# Contributing to WeiUI

Please follow the [code of conduct](.github/CODE_OF_CONDUCT.md). Identify the [review areas](.github/MAINTAINERS.md), current [task](ROADMAP.md) and [architecture decision](docs/design/decisions.md). Older [design material](docs/historical-index.md) records context.

## Set up

1. Clone the repository. Use a CI-compatible Node version for development (see [supported versions](VERSIONING.md)) and the exact pnpm from `packageManager`.
2. `pnpm install --frozen-lockfile`
3. Inspect `pnpm check:changed --plan --json` before running affected checks. Check the selected packages, cache status and reasons for broader work.
4. Use the smallest relevant existing checks during development. Before committing, run `pnpm check:changed --bail` on the full diff and record the result. Reserve full verification, the browser matrix and production docs end-to-end checks for the authorized frozen candidate.

Real-browser tests are not in `pnpm verify`: `pnpm build`, then `pnpm test:browser` (Playwright; `pnpm --filter @weiui/browser-tests exec playwright install chromium` the first time). Read [`packages/browser-tests/README.md`](packages/browser-tests/README.md) before changing a scenario or a known-failure entry.

The code is formatted and linted by [Biome](https://biomejs.dev) (`biome.json`); line endings are LF everywhere (`.gitattributes`). A `biome-ignore ... baseline 2026-12-16` comment marks a finding that predates the linter: settle it when you rework that code, and do not add new ones with that reason.

## Where things live

```text
packages/tokens    design tokens and the theme generator
packages/css       the canonical stylesheet
packages/a11y      accessibility utilities
packages/core      framework-neutral behavior, ARIA, anatomy, the component specification and the registry
packages/react     React: unstyled layer (src/headless), styled components, AI components, heavy subpaths
packages/vue, packages/svelte, packages/elements   native adapters
packages/scenarios         the behavior scenarios every runtime must pass
packages/browser-tests     those scenarios and audits in real browsers
packages/icons     icon data and generated renderers
packages/cli, packages/mcp  the command line and the MCP server
packages/composer-engine    design documents and exports
packages/genui              schema-based UI and runtime integrations
packages/ui        assembles the published package
apps/docs          the documentation site
evals/             the agent evaluation task set and grader
```

Read [the multi-runtime architecture](docs/design/multi-runtime.md) first. The rules, enforced by `pnpm check:boundaries`:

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

- [ ] Affected checks pass. Explain any intentional change to a baseline, include its diff and list pending gates.
- [ ] Shared state, ARIA and keyboard behavior has Core tests; the runtime has adapter tests and the scenario passes.
- [ ] Default 44px targets, fine-pointer compact behavior, focus visibility, keyboard interaction and reduced motion are intact; CSS uses `--wui-*` tokens and logical properties.
- [ ] Nothing reads a browser global at import time, and ids are deterministic (SSR safe).
- [ ] Untrusted content (model output, URLs) is rendered as text, never as HTML.
- [ ] Docs, the registry and the migration notes are updated; a user-visible change has a changeset.

## Changesets

`@wx-dev/ui`, `@wx-dev/ui-cli` and `@wx-dev/ui-mcp` are released on one version line. Add a changeset (`pnpm changeset`) for a change to public behavior or API, naming `@wx-dev/ui`. See [RELEASING.md](RELEASING.md).

## Reporting a security problem

Privately, as in [SECURITY.md](.github/SECURITY.md); not in an issue.
