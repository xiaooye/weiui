# @wx-dev/ui

## 0.5.4

### Patch Changes

- 4a9542b: Use the React prop declarations to distinguish optional callbacks from required controller options. Keep example imports in component descriptions and supply React examples for all 93 registry entries, including the 18 Preview AI components.
  
  Component filters now include Form and SearchInput under form, AI components under ai, and related providers and layout items in their respective groups. Component APIs and saved designs are unchanged.

## 0.5.3

### Patch Changes

- 1470306: Complete the summaries and documentation links for all 93 components. MCP search results and offline CLI component pages link directly to each component’s guide, including the 18 Preview AI components.
  
  Registry index entries and MCP search results now include an optional `docs` path. The existing `url` still points to the component’s JSON record. Older indexes without `docs` remain supported.

## 0.5.2

### Patch Changes

- 4ea8938: Show the selected runtime’s Preview AI imports in the agent kit. Limit Form documentation to its own section so the CLI and MCP omit keyboard and role guidance for neighboring controls.

## 0.5.1

### Patch Changes

- 5b35e18: Keep a view interactive when a focus callback reopens it during an exit. In Web Components, release an explicit motion target when it leaves the host and resume tracking it if it returns.

## 0.5.0

### Minor Changes

- df3ca2a: Review a selection of host edits with `reviewSelection` from `@wx-dev/ui/genui/exchange` (Preview). Composer and MCP now use the same ordered replay and report the net changes to each field. The exchange v1 file format and host save permissions are unchanged.

## 0.4.0

### Minor Changes

- 475ada4: Review a public projection with `read_design` and propose changes with `edit_design`. Composer shows permitted choices and lets people review individual edits. Upgrade projection readers before enabling `choices` in `@wx-dev/ui/genui/exchange` and bump the host catalog revision. Older readers reject this field. The host retains authority to save. Usage checks now avoid looking up unlisted application and icon names in the online registry.

## 0.3.0

### Minor Changes

- 0eccdf2: Preview interruptible motion for React, Vue, Svelte and Custom Elements. Use the new GenUI file exchange entry to share a restricted projection with Composer, review selected changes and apply them against the host's current revision. Look up the workflow catalog in the registry, CLI and MCP server.

## 0.2.0

### Minor Changes

- Use `weiui context --file` to review a local UI file offline with matching packages. Reports separate warning codes from unresolved locations and identify the exact source snapshot.

  Avoid reporting WeiUI utilities such as `wui-text-2xl` as Tailwind classes in WUI008.
- Resolve direct Elements imports to the Core modules they use. Inspect required part positions with `partPlacement` from `@wx-dev/ui/core/spec` and detect duplicate identities within a root with `partIdentity` from `@wx-dev/ui/core`. The usage checker and generated interfaces now report conflicting static dialog and tab parts.

### Patch Changes

- Keep menu edges and click targets aligned with the trigger throughout the opening and closing fade.
- Opt in to a two-column settings grid inside wide cards with `data-layout="settings"`, a bottom sheet on narrow dialogs with `data-narrow="sheet"`, or a title bar drag area on desktop app bars with `data-window-controls`. Existing layouts keep their defaults.
- Use `connectAiStrings` from `@wx-dev/ui/elements/ai` with a locale pack to translate built-in conversation labels within a light DOM container. Existing pages retain the default strings.
- Report a possible JSX child-provided Dialog or Drawer title as unresolved in CLI and MCP usage checks. Keep WUI005 for missing names that can be determined locally.

  Document host callbacks and cleanup in exported settings and dashboard projects and offline briefs. Improve settings layout at large text sizes, release pending actions on disconnect, and preserve the selected dashboard period during state previews.
- Report the UI package version in MCP and generated agent skills. Link the package guides to the release record and framework matrix.
- Read project runtime and component import availability as JSON with `weiui context`.
- Add opt-in visual defaults for component trees. React, Vue and Svelte accept `defaults` on WeiUIProvider. Elements can bind declarative defaults with `connectDefaults(root)`. Explicit component props continue to win.
- Add cancelable outside interactions to Select, Combobox, MultiSelect, AutoComplete and DatePicker. React, Vue and Svelte expose `onInteractOutside` on the popup parts of Select and Combobox and on the root of the three self-contained controls. Elements exposes the cancelable `interact-outside` event.

## 0.1.0

### Minor Changes

- First release under the new name: WeiUI ships as the one package `@wx-dev/ui`, every runtime and layer a subpath of it (`/react`, `/react/headless`, `/react/ai`, `/react/editor`, `/react/chart`, `/react/data-table`, `/vue`, `/svelte`, `/elements`, `/core`, `/css`, `/tokens`, `/icons`, `/a11y`). React, Vue and Svelte, and the editor's, charts' and data table's libraries, are optional peers: install only what you use. The command-line tool is `@wx-dev/ui-cli` (command `weiui`) and the MCP server `@wx-dev/ui-mcp`, released with the same version. Public names follow one rule set; `npx @wx-dev/ui-cli migrate src --package-names` previews changes to legacy imports and API names. Review the report before adding `--write`. See [migration notes](../../MIGRATION.md) for manual changes to controlled values, focus, keyboard behavior and native markup. The CSS entry includes a declaration for side-effect imports with TypeScript 6. See [the supported versions](../../VERSIONING.md) for the runtime and integration peer ranges.
- Introduce WeiUI's framework-neutral semantic Core, native React/Vue/Svelte/Elements runtimes, neutral icon data, runtime-aware Composer/MCP/CLI tooling, and migration from `@weiui/headless` to `@wx-dev/ui/react/headless`.
