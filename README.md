<p align="center"><strong>◎ &nbsp;&nbsp; ◐ &nbsp;&nbsp; ✓ &nbsp;&nbsp; ∅</strong></p>
<h1 align="center">WeiUI</h1>
<p align="center"><strong>One semantic design system, multiple native runtimes.</strong></p>
<p align="center">Design tokens · canonical CSS · shared behavior/a11y · React · Vue · Svelte · Web Components</p>

<p align="center">
  <a href="https://ui.wei-dev.com/">Website</a> ·
  <a href="https://ui.wei-dev.com/docs/getting-started">Docs</a> ·
  <a href="https://ui.wei-dev.com/docs/components">Components</a> ·
  <a href="https://ui.wei-dev.com/playground">Playground</a> ·
  <a href="https://ui.wei-dev.com/composer">Composer</a> ·
  <a href="https://ui.wei-dev.com/themes">Themes</a>
</p>

> [!IMPORTANT]
> WeiUI is no longer architected as “React plus framework-neutral CSS.” `@weiui/core` owns reusable state, event intent, ARIA derivation, collection logic and anatomy; each official framework package renders natively. `@weiui/css` remains the canonical visual contract.
>
> Unstyled React code uses `@weiui/react/headless`: accessible compound components and hooks, no styles.

## Install

WeiUI is published as one package with every runtime and layer as a subpath; the CLI and the MCP server are its two companions. How to install and use it, per runtime: the package page, [`packages/ui/README.md`](packages/ui/README.md) (its package names are filled in by the build), and the [documentation](https://ui.wei-dev.com/docs/getting-started). How it is released: [RELEASING.md](RELEASING.md).

The `@weiui/*` names below are the workspace's internal build units. They are never published: `packages/ui` assembles them into the published package, where `@weiui/react` is the `/react` subpath, `@weiui/css` the `/css` subpath, and so on.

## Architecture

```text
@weiui/tokens ──► @weiui/css
                     ▲
                     │ canonical classes + data anatomy
@weiui/a11y ──► @weiui/core
                     │
          ┌──────────┼──────────┬──────────┐
          ▼          ▼          ▼          ▼
       React        Vue       Svelte    Elements
```

The rules are simple:

- Tokens and Core import no UI framework.
- Reusable interaction semantics and accessibility state live in Core where technically reasonable.
- React, Vue and Svelte use their own native lifecycle/composition models.
- Runtime packages never depend on another runtime package.
- Stable `.wui-*`, `data-wui-component`, `data-part`, `data-state`, `data-selected`, `data-highlighted`, `data-disabled`, `data-size` and `data-variant` hooks form the visual/semantic bridge.
- Heavy ecosystem integrations remain isolated rather than contaminating the shared runtime.

See [`MULTI-RUNTIME-ARCHITECTURE.md`](MULTI-RUNTIME-ARCHITECTURE.md) for the contract and [`MIGRATION-MULTI-RUNTIME.md`](MIGRATION-MULTI-RUNTIME.md) for upgrading existing code.

## Packages

| Package           | Responsibility                                                                      |
| ----------------- | ----------------------------------------------------------------------------------- |
| `@weiui/tokens`   | Framework-neutral design tokens                                                     |
| `@weiui/css`      | Canonical framework-neutral visual contract                                         |
| `@weiui/a11y`     | Accessibility validation utilities                                                  |
| `@weiui/core`     | Framework-neutral state, events, ARIA derivation, collections, anatomy and metadata |
| `@weiui/react`    | Native React renderer; `./headless`, `./editor`, `./data-table`, `./chart` subpaths |
| `@weiui/vue`      | Native Vue 3 Composition API renderer                                               |
| `@weiui/svelte`   | Native Svelte 5 source runtime                                                      |
| `@weiui/elements` | Optional light-DOM Custom Elements distribution with explicit registration          |
| `@weiui/icons`    | Framework-neutral icon data plus React/Vue/Svelte/SVG adapters                      |
| `@weiui/cli`      | Runtime detection, scaffolding and token workflows                                  |
| `@weiui/mcp`      | Framework-neutral component metadata and runtime-aware examples for AI tooling      |

## Portability

WeiUI classifies components by what should be shared:

- **A — Visual primitives:** tokens + CSS + thin native renderer.
- **B — Interactive primitives:** Core behavior/a11y + native renderer + CSS.
- **C — Complex composites:** share state/selection/a11y where practical; renderer may own substantial logic.
- **D — Ecosystem integrations:** framework-specific by design.

Required cross-runtime Class B coverage includes Accordion, Dialog, Menu, Popover, Select, Tabs, Tooltip, Combobox, Checkbox and Switch, alongside Button and a useful visual primitive set. The machine-readable registry in `@weiui/core/registry` is the runtime-support authority used by Composer, MCP and CLI.

## React ecosystem integrations

These intentionally remain React-specific and isolated from the base barrel:

- `/react/editor`: `Editor` (Tiptap React)
- `/react/data-table`: `DataTable` (TanStack React Table)
- `/react/chart`: `BarChart` and the other charts (Recharts)

Importing `Button` from `/react` does not import those heavy integration entrypoints, and their libraries are optional peers: needed only when the subpath is imported.

## Tooling

- **Composer** stores semantic WeiUI nodes and can generate React, Vue, Svelte and HTML/Elements output from the same composition.
- **MCP** returns canonical portability/anatomy/runtime metadata from Core rather than treating React source as the schema.
- **CLI** detects React/Next, Vue/Nuxt, Svelte/SvelteKit, Astro/plain HTML, with explicit `--framework` overrides.
- **Icons** are generated from one neutral source into all supported renderer formats.

## Verification

```bash
pnpm install --frozen-lockfile
pnpm check:boundaries
pnpm build
pnpm test
pnpm check:parity
pnpm check:ssr
pnpm check:fixtures
pnpm --filter @weiui/tokens validate
```

The repository remains a pnpm + Turborepo monorepo. `apps/docs` is the product/docs surface; reusable packages live under `packages/`. Existing Cloudflare deployment remains unchanged.

## Status

WeiUI is pre-1.0 and actively developed. Multi-runtime packages are intentionally allowed to expose framework-native syntax rather than fake syntax parity. Semantic state, accessibility relationships, anatomy and visual identity are the shared contract.

## License

WeiUI is distributed under the [MIT License](LICENSE).
