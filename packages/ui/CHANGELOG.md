# @wx-dev/ui

## 0.1.0

### Minor Changes

- cbc61e0: First release under the new name: WeiUI ships as the one package `@wx-dev/ui`, every runtime and layer a subpath of it (`/react`, `/react/headless`, `/react/ai`, `/react/editor`, `/react/chart`, `/react/data-table`, `/vue`, `/svelte`, `/elements`, `/core`, `/css`, `/tokens`, `/icons`, `/a11y`). React, Vue and Svelte, and the editor's, charts' and data table's libraries, are optional peers: install only what you use. The command-line tool is `@wx-dev/ui-cli` (command `weiui`) and the MCP server `@wx-dev/ui-mcp`, released with the same version. Public names follow one rule set; `npx @wx-dev/ui-cli migrate src --package-names` previews changes to legacy imports and API names. Review the report before adding `--write`. See [migration notes](../../MIGRATION.md) for manual changes to controlled values, focus, keyboard behavior and native markup. The CSS entry includes a declaration for side-effect imports with TypeScript 6. See [the supported versions](../../VERSIONING.md) for the runtime and integration peer ranges.
- b661c0d: Introduce WeiUI's framework-neutral semantic Core, native React/Vue/Svelte/Elements runtimes, neutral icon data, runtime-aware Composer/MCP/CLI tooling, and migration from `@weiui/headless` to `@wx-dev/ui/react/headless`.
