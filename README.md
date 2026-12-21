<h1 align="center">WeiUI</h1>
<p align="center"><strong>An accessible design system that runs natively in React, Vue, Svelte and plain HTML.</strong></p>

<p align="center">
  <a href="https://ui.wei-dev.com/">Website</a> ·
  <a href="https://ui.wei-dev.com/docs/getting-started">Docs</a> ·
  <a href="https://ui.wei-dev.com/docs/components">Components</a> ·
  <a href="https://ui.wei-dev.com/docs/ai-guide">For AI agents</a> ·
  <a href="https://ui.wei-dev.com/playground">Playground</a> ·
  <a href="https://ui.wei-dev.com/themes">Themes</a>
</p>

Behavior, state and accessibility are written once, in a framework-neutral core. Each runtime binds that core to its own rendering (React components, Vue components with `v-model` and slots, Svelte 5 components with `bind:` and snippets, Custom Elements over your own HTML), and one stylesheet of `wui-` classes and design tokens styles them all. Colors are generated so that contrast is met by construction, and every control is at least 44 by 44 CSS pixels.

## One package

WeiUI is published as one package, `@wx-dev/ui`, with every runtime and layer as a subpath. The command line (`@wx-dev/ui-cli`, command `weiui`) and the MCP server (`@wx-dev/ui-mcp`) are its two companions.

| Subpath                                            | What                                                                                                              |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `@wx-dev/ui/react`                                 | React components. `/react/headless` is the unstyled layer, `/react/ai` and `/react/ai/headless` the AI components |
| `@wx-dev/ui/react/editor`, `/chart`, `/data-table` | Heavy integrations (Tiptap, Recharts, TanStack Table), each with optional peers you install only if you import it |
| `@wx-dev/ui/vue`, `/svelte`, `/elements`           | The same components for Vue 3.5, Svelte 5.29 and Custom Elements (`wui-*`)                                        |
| `@wx-dev/ui/css`, `/tokens`                        | The stylesheet (usable without any runtime) and the design tokens, with the theme generator                       |
| `@wx-dev/ui/core`, `/icons`, `/a11y`               | The framework-neutral behavior, the icons, and the accessibility utilities                                        |

React, Vue and Svelte are optional peer dependencies: you install the one you use. Node 20.19 or newer is needed for the tooling.

## Quick start

```bash
npm install @wx-dev/ui react@19 react-dom@19 @floating-ui/react@^0.27.20
```

```tsx
import "@wx-dev/ui/tokens/tokens.css";
import "@wx-dev/ui/css";
import { Button } from "@wx-dev/ui/react";

export function Hello() {
  return <Button variant="solid">Hello WeiUI</Button>;
}
```

Dark mode is the `.dark` class on `<html>` or on any subtree. Guides per runtime, with the first dialog, tab list and form: [React](https://ui.wei-dev.com/docs/getting-started/react), [Vue](https://ui.wei-dev.com/docs/getting-started/vue), [Svelte](https://ui.wei-dev.com/docs/getting-started/svelte) and [plain HTML](https://ui.wei-dev.com/docs/getting-started/elements).

## What you get

- **86 components**: all in React; 20 so far in Vue, Svelte and Elements (see the [runtime matrix](https://ui.wei-dev.com/docs/components)).
- **Theming** from a brand color, radius, density and fonts, with every contrast pair solved against its surfaces: [Theming](https://ui.wei-dev.com/docs/theming). Tokens are also published in the DTCG format.
- **AI components** for React, in preview: a streaming conversation, prompt input, tool calls, reasoning, citations and human approval, built so that model output is never trusted as HTML: [AI components](https://ui.wei-dev.com/docs/ai-components).
- **For coding agents**: `weiui init` writes `AGENTS.md`, rules for Claude Code, Cursor and Copilot, and a Claude skill; an MCP server with fourteen tools; `llms.txt`; usage rules (`WUI001` to `WUI009`) and development diagnostics (`WUI1xx`, `WUI2xx`) that say what is wrong and how to fix it: [Building with AI agents](https://ui.wei-dev.com/docs/ai-guide).
- **The platform first**: native `<dialog>`, the Popover API and CSS anchor positioning where they exist, with fallbacks where they do not: [Browser support](https://ui.wei-dev.com/docs/browser-support).
- **What is and is not verified** about accessibility, stated plainly: [Accessibility statement](https://ui.wei-dev.com/docs/accessibility-statement).

## Developing

```bash
pnpm install --frozen-lockfile
pnpm verify        # everything CI runs, in its order
pnpm test:browser  # the real-browser tests (needs Playwright browsers); a separate CI job
```

`pnpm verify` runs lint and format (Biome), the exemption and package-boundary checks, the build, the check of the packed tarballs, the component specification, public API, naming-consistency, size and tree-shaking budgets checks, type checks, unit and behavior tests, the evaluation grader's self-test, runtime parity, server-rendering import safety, consumption fixtures and the token contrast validation. It does not run a browser. `pnpm test:browser` runs every shared behavior scenario in React, Vue, Svelte and Elements with real input in Chromium (and Firefox and WebKit where installed), and audits every state with axe across light, dark, right-to-left, forced colors, reduced motion, more contrast, touch and reflow. See [CONTRIBUTING.md](CONTRIBUTING.md) and [CLAUDE.md](CLAUDE.md).

## Repository

```text
packages/tokens          design tokens and the theme generator
packages/css             the canonical stylesheet
packages/a11y            accessibility utilities
packages/core            framework-neutral behavior, ARIA, anatomy, the component specification and registry
packages/react|vue|svelte|elements   the four runtimes, native to each framework
packages/icons           icon data and generated renderers
packages/scenarios       behavior scenarios every runtime must pass
packages/browser-tests   the same scenarios and audits in real browsers
packages/genui           generative UI documents (in development, private)
packages/cli, mcp        the command line and the MCP server
packages/ui              assembles the published package from the above
apps/docs                the documentation site, Playground, Composer and Theme Builder
evals/                   the task set and grader for measuring how well agents use WeiUI
```

The `@weiui/*` names in the workspace are internal build units; they are never published. See [MULTI-RUNTIME-ARCHITECTURE.md](MULTI-RUNTIME-ARCHITECTURE.md) for the contract between the layers.

## Status

Version **0.1.0**, the first release; it is prepared and not yet published ([RELEASING.md](RELEASING.md)).

- **Stable**: the styled and unstyled components, the CSS, the tokens, the core, the CLI and the MCP server, within the rules of [VERSIONING.md](VERSIONING.md), under 0.x semantics: a minor release may break, and says so.
- **Preview**: the 20 AI components (`/react/ai`) and everything in `packages/genui`. Their interface may still change in a minor release.
- **Ecosystem integrations**: Editor, DataTable and Chart depend on third-party libraries and follow them.
- **Not done yet**: components beyond the first 20 in Vue, Svelte and Elements; Vue, Svelte and Elements bindings for the AI components; Firefox and WebKit runs outside CI; passes with real screen readers; visual regression baselines; running the agent evaluation set with a model. The list is in [ROADMAP.md](ROADMAP.md).

Coming from the `@weiui/*` names or from earlier code? [MIGRATION.md](MIGRATION.md) lists every renamed prop and ships a codemod: `npx @wx-dev/ui-cli migrate src --write`.

## License

The [BSD with attribution license](LICENSE) (`BSD-3-Clause-Attribution`) permits commercial use and modification. When redistributing source or binaries, including renamed forks, retain the copyright, conditions, disclaimer and this acknowledgment.

> This product includes software developed by the WeiUI project (https://github.com/xiaooye/weiui).
