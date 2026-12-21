# Using and modifying WeiUI

For both WeiUI milestones, start with [the execution plan](SUBAGENT-PLAN.md), [handoff rules](ROADMAP.md#任务交接规则), and the current task sheet. Follow the prerequisite IDs across sheets. Historical notes are reference only.

When the user authorizes delegation, select each subagent's model and reasoning effort from the execution plan's routing table, subject to session availability. Keep the user's main session settings.

## Architecture rules

1. Choose a native WeiUI runtime when behavior/components are needed: `@weiui/react`, `@weiui/vue`, `@weiui/svelte`, or `@weiui/elements`. CSS-only use remains `@weiui/tokens` + `@weiui/css`.
2. `@weiui/core` owns portable state, event intent, ARIA derivation, collections, IDs/relationships, anatomy and component metadata. It must never import a UI framework.
3. Runtime packages render natively and never depend on another runtime package. Vue/Svelte must not route through React or Custom Elements.
4. Unstyled React code uses `@weiui/react/headless` (`packages/react/src/headless`): accessible compound components and hooks with no styles. The styled components are built on it; it never imports them.
5. Heavy React integrations stay on `@weiui/react/editor`, `@weiui/react/data-table`, and `@weiui/react/chart`.
6. `@weiui/css` is the canonical visual contract. Prefer `.wui-*`, `data-wui-component`, `data-part`, `data-state`, `data-disabled`, `data-selected`, `data-highlighted`, `data-size` and `data-variant` over framework-private styling truth.
7. Icon-only controls require accessible names. Follow WAI-ARIA keyboard/focus patterns and preserve 44px minimum interactive targets.
8. No import-time DOM, `Date.now()` IDs or `Math.random()` IDs in Core/public runtimes. Defer measurement/focus work to framework lifecycle.

## Component metadata

`@weiui/core/registry` is the machine-readable source of truth for portability class, semantic anatomy and runtime availability. Docs, Composer, MCP and CLI may enrich it but must not invent a competing support matrix.

## Tooling

- `npx @wx-dev/ui-cli list`
- `npx @wx-dev/ui-cli init --framework vue`
- `npx @wx-dev/ui-cli add Button --framework svelte` (prints the import, the CSS import and an example; writes nothing)
- `npx @wx-dev/ui-cli describe Button`
- MCP: `@wx-dev/ui-mcp` exposes component metadata and runtime-aware examples.

## Verification

### CI changes and release retries

- Before pushing, record the exact revision, event, workflows, job matrix, expected cache keys and evidence that can be reused. A workflow edit creates a new run on PR synchronization. Distinguish jobs that GitHub schedules from commands that actually execute. Report an observed cache hit only after checking the job log.
- Trace each release archive entry to its producer, including files outside `dist`. Declare every generated directory in the producer's Turbo outputs. Check the CLI's `docs/`, MCP's `data/` and the docs registry explicitly. Verify assembly from a clean destination restored from a warm cache and compare the archive contents. Keep the existing cache and the user's working tree intact.
- When changing browser images or launch commands, check the actual container user, home ownership, executable, libraries and writable paths before starting the matrix. Confirm each affected engine launches in that environment. A version number alone is insufficient.
- On failure, isolate the earliest failing step and its dependent jobs. Preserve successful artifacts, match input fingerprints and verify report checksums. Retry only affected work. If a fresh push is necessary, account for every triggered workflow and any cancellations first. Keep all acceptance checks and budgets intact.
- Stop the current pipeline on the first failed gate. Enable matrix fail-fast, cancel independent work for the same event, branch and commit, and keep report, merge and publish jobs behind successful prerequisites. Never cancel a different revision or interrupt an in-flight package upload. Do not restart CI after an explicit stop until the user authorizes it.

Before a commit run `pnpm check:changed`: only the checks the change can affect, from the table in `scripts/lib/checks.mjs`, a check that already passed on the same inputs from its cache (`--plan --json` prints the plan and why, without running; `--no-cache` reruns everything); the whole `pnpm verify` and the full browser suite run once, when a milestone closes and before a push to `main` — see `CLAUDE.md`, Required checks. `scripts/full-run-gate.mjs` enforces it: in an agent environment outside CI, `pnpm verify` and an unscoped `pnpm test:browser` exit with code 3; `WUI_FULL_RUN=owner` releases them only when the repository owner has explicitly asked for the full run in the conversation. Run `pnpm verify` before merging to `main`: lint and format (Biome, warnings fail), package boundaries, build, type checks of every package, tests, runtime parity, SSR import safety, consumption fixtures and token contrast — what CI runs, in its order.

Which test files cover a source file: `pnpm test:for <file…>` (the import chain for each with `--json`; `--run` runs just those, per package, through the guard). Outside CI a Vitest run prints one line when it passes and one JSON line per failure (package, file, test, scenario id, component, message, expected / actual, `file:line`, the specification entry, the command that reruns it); `WUI_TEST_OUTPUT=human` or a `--reporter` gives Vitest's own output, `--json-out=<file>` writes the result to a file.
