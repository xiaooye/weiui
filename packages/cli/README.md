# @weiui/cli

Part of [WeiUI](https://github.com/xiaooye/weiui).
CLI for scaffolding and maintaining WeiUI design system installs.

## Install

```bash
pnpm add -D @weiui/cli
# or run ad-hoc
pnpx @weiui/cli <command>
```

## Commands

### `weiui context [components...]`

Run `npx @weiui/cli context Button PromptInput DataTable` in your app. The JSON reports `runtime`, `installed` and each component's `module` and `status`. The `--framework vue` flag overrides weiui.config.json, then dependency detection. A lone index.html selects Elements.

A null module means the runtime is unclear or unsupported. A null version means the local node_modules manifest could not be verified. Check hoisted packages separately. Matching UI and CLI versions include `workflows` with Preview motion and Composer exchange contracts.

For an offline review, run `npx @weiui/cli context Dialog --file src/Settings.tsx` with matching UI, CLI and MCP versions. The CLI reads one JSX, TSX, Vue, Svelte or HTML file and the bundled registry. It never runs project code or sends data. Keep the `review` local. It includes a SHA-256 digest, syntax, warning codes and unresolved locations. It omits source, filenames, scripts and dependency ranges.

Run `npx @weiui/cli check-usage` for details and a failing exit code on warnings. Check unresolved names, spreads and dynamic values in the app, then regenerate the report.

### `weiui init`

Creates `weiui.config.json`, prints the install snippet, and writes the agent kit (below). Skips what exists. `--no-agent-kit` leaves the kit out, `--agents agents,claude,cursor,copilot` picks files, `--dry-run` writes nothing.

```bash
pnpx @weiui/cli init
```

### `weiui agent-kit`

Writes what a coding agent needs to use WeiUI: `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/weiui.mdc`, `.github/copilot-instructions.md` and the Claude skill `.claude/skills/weiui/` with reference files. Content comes from the spec and the rule tables. Re-running is safe: the block between the WeiUI markers is replaced, text you wrote outside it is kept. Options: `--framework`, `--agents`, `--dry-run`.

### `weiui add <Name>`

Prints how to use a component in this project: the import, the stylesheet import and the docs' minimal example as a file to paste (a React component, a Vue or Svelte block, or the Custom Element's `define…()` call). `--framework` picks the runtime (default: detected from `package.json`). It writes nothing and copies no component source: the styled components are built on helpers of the library that are not public, so a copy would not stay correct; restyle them with the tokens and `wui-*` classes, or build your own on `@weiui/react/headless`.

### `weiui docs [name]`

Prints the docs bundled with the package (one Markdown file per component, plus `index`, `migration`, `diagnostics`, `tokens`). No network.

### `weiui check-usage <files...>`

Checks React JSX/TSX, Vue, Svelte and HTML against WUI001–WUI014. Rule violations exit with status 1. Analysis limitations are reported separately.

An `unresolved` line alone does not fail the command. For a JSX dialog whose title may be rendered by a child component, inspect the accessible name in each open state before changing the markup.

### `weiui tokens build`

Compiles the design tokens to CSS custom properties, TypeScript declarations, and flat JSON. Delegates to `pnpm --filter @weiui/tokens build`, so it only works inside the monorepo today.

### `weiui tokens validate`

Validates the configured contrast thresholds for text, fills and non-text elements in the WeiUI workspace. A failed check exits with a nonzero status.

Both tokens commands require the source workspace. For a standalone application, use `createTheme` and `themeToCss` from `@weiui/tokens`.

## License

The [BSD with attribution license](https://github.com/xiaooye/weiui/blob/main/LICENSE) (`BSD-3-Clause-Attribution`) permits commercial use and modification. When redistributing source or binaries, including renamed forks, retain the copyright, conditions, disclaimer and this acknowledgment.

> This product includes software developed by the WeiUI project (https://github.com/xiaooye/weiui).
