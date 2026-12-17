# @weiui/cli

CLI for scaffolding and maintaining WeiUI design system installs.

## Install

```bash
pnpm add -D @weiui/cli
# or run ad-hoc
pnpx @weiui/cli <command>
```

## Commands

### `weiui init`

Creates `weiui.config.json`, prints the install snippet, and writes the agent kit (below). Skips what exists. `--no-agent-kit` leaves the kit out, `--agents agents,claude,cursor,copilot` picks files, `--dry-run` writes nothing.

```bash
pnpx @weiui/cli init
```

### `weiui agent-kit`

Writes what a coding agent needs to use WeiUI: `AGENTS.md`, `CLAUDE.md`, `.cursor/rules/weiui.mdc`, `.github/copilot-instructions.md` and the Claude skill `.claude/skills/weiui/` with reference files. Content comes from the spec and the rule tables. Re-running is safe: the block between the WeiUI markers is replaced, text you wrote outside it is kept. Options: `--framework`, `--agents`, `--dry-run`.

### `weiui docs [name]`

Prints the docs bundled with the package (one Markdown file per component, plus `index`, `migration`, `diagnostics`, `tokens`). No network.

### `weiui check-usage <files...>`

Checks files against the usage rules (WUI001-009); exits 1 on findings.

### `weiui tokens build`

Compiles the design tokens to CSS custom properties, TypeScript declarations, and flat JSON. Delegates to `pnpm --filter @weiui/tokens build`, so it only works inside the monorepo today.

### `weiui tokens validate`

Runs the WCAG AAA contrast validator over every semantic token pair. Exits non-zero on failure.

## Status

v0.0.1. Commands cover the bootstrap flow; a future release will detach `tokens build` and `tokens validate` from the monorepo so consumers can run them against their own config.
