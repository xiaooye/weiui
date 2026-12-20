---
"@wx-dev/ui": minor
---

First release under the new name: WeiUI ships as the one package `@wx-dev/ui`, every runtime and layer a subpath of it (`/react`, `/react/headless`, `/react/ai`, `/react/editor`, `/react/chart`, `/react/data-table`, `/vue`, `/svelte`, `/elements`, `/core`, `/css`, `/tokens`, `/icons`, `/a11y`). React, Vue and Svelte, and the editor's, charts' and data table's libraries, are optional peers: install only what you use. The command-line tool is `@wx-dev/ui-cli` (command `weiui`) and the MCP server `@wx-dev/ui-mcp`, released with the same version. Public names follow one rule set; `npx @wx-dev/ui-cli migrate src --write --package-names` rewrites code written for the old `@weiui/*` packages (see MIGRATION.md).

The CSS entry includes a declaration for side-effect imports with TypeScript 6. See [the supported versions](../VERSIONING.md) for the runtime and integration peer ranges.
