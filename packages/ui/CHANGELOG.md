# @wx-dev/ui

## 0.2.0

### Minor Changes

- c75a2d3: Resolve direct Elements imports to the Core modules they use. Inspect required part positions with `partPlacement` from `@wx-dev/ui/core/spec` and detect duplicate identities within a root with `partIdentity` from `@wx-dev/ui/core`. The usage checker and generated interfaces now report conflicting static dialog and tab parts.

### Patch Changes

- f798f16: Opt in to a two-column settings grid inside wide cards with `data-layout="settings"`, a bottom sheet on narrow dialogs with `data-narrow="sheet"`, or a title bar drag area on desktop app bars with `data-window-controls`. Existing layouts keep their defaults.
- 5a61996: Use `connectAiStrings` from `@wx-dev/ui/elements/ai` with a locale pack to translate built-in conversation labels within a light DOM container. Existing pages retain the default strings.
- 7c8e159: Report the UI package version in MCP and generated agent skills. Link the package guides to the release record and framework matrix.
- 751cecb: Read project runtime and component import availability as JSON with `weiui context`.
- e9e69d0: Add opt-in visual defaults for component trees. React, Vue and Svelte accept `defaults` on WeiUIProvider. Elements can bind declarative defaults with `connectDefaults(root)`. Explicit component props continue to win.
- a552939: Add cancelable outside interactions to Select, Combobox, MultiSelect, AutoComplete and DatePicker. React, Vue and Svelte expose `onInteractOutside` on the popup parts of Select and Combobox and on the root of the three self-contained controls. Elements exposes the cancelable `interact-outside` event.

## 0.1.0

### Minor Changes

- cbc61e0: First release under the new name: WeiUI ships as the one package `@wx-dev/ui`, every runtime and layer a subpath of it (`/react`, `/react/headless`, `/react/ai`, `/react/editor`, `/react/chart`, `/react/data-table`, `/vue`, `/svelte`, `/elements`, `/core`, `/css`, `/tokens`, `/icons`, `/a11y`). React, Vue and Svelte, and the editor's, charts' and data table's libraries, are optional peers: install only what you use. The command-line tool is `@wx-dev/ui-cli` (command `weiui`) and the MCP server `@wx-dev/ui-mcp`, released with the same version. Public names follow one rule set; `npx @wx-dev/ui-cli migrate src --package-names` previews changes to legacy imports and API names. Review the report before adding `--write`. See [migration notes](../../MIGRATION.md) for manual changes to controlled values, focus, keyboard behavior and native markup. The CSS entry includes a declaration for side-effect imports with TypeScript 6. See [the supported versions](../../VERSIONING.md) for the runtime and integration peer ranges.
- b661c0d: Introduce WeiUI's framework-neutral semantic Core, native React/Vue/Svelte/Elements runtimes, neutral icon data, runtime-aware Composer/MCP/CLI tooling, and migration from `@weiui/headless` to `@wx-dev/ui/react/headless`.
