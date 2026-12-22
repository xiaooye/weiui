<p align="center">
  <a href="https://ui.wei-dev.com/"><img src="apps/docs/public/weiui.svg" width="80" height="80" alt="WeiUI home" /></a>
</p>

<h1 align="center">WeiUI</h1>

<p align="center"><strong>An accessible, AI-native design system by Wei Dev.</strong></p>
<p align="center">React, Vue, Svelte and Web Components.<br />From a single CSS variable to a complete tool approval flow.</p>

<p align="center">
  <a href="https://ui.wei-dev.com/docs/why-weiui">Why WeiUI</a> ·
  <a href="https://ui.wei-dev.com/docs/getting-started">Quick start</a> ·
  <a href="https://ui.wei-dev.com/docs/components">Components</a> ·
  <a href="https://ui.wei-dev.com/playground">Playground</a> ·
  <a href="https://ui.wei-dev.com/docs/ai-guide">AI agents</a> ·
  <a href="https://ui.wei-dev.com/zh">简体中文</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@wx-dev/ui"><img alt="npm version" src="https://img.shields.io/npm/v/%40wx-dev%2Fui?color=154af0" /></a>
  <a href="https://github.com/xiaooye/weiui/actions/workflows/ci.yml"><img alt="CI on main" src="https://github.com/xiaooye/weiui/actions/workflows/ci.yml/badge.svg?branch=main" /></a>
  <a href="https://ui.wei-dev.com/docs/accessibility-statement"><img alt="Accessibility target WCAG 2.2 AA" src="https://img.shields.io/badge/target-WCAG%202.2%20AA-087965" /></a>
  <a href="LICENSE"><img alt="BSD with attribution" src="https://img.shields.io/badge/license-BSD%20with%20attribution-52647d" /></a>
</p>

<!-- weiui:release -->
**[WeiUI 0.5.0](https://www.npmjs.com/package/@wx-dev/ui/v/0.5.0)** · 93 components · 14 MCP tools

React **93** · Vue **90** · Svelte **90** · Web Components **90**
<!-- /weiui:release -->

[Published packages and runtime matrix](https://ui.wei-dev.com/facts.json) · [Verification and limits](https://ui.wei-dev.com/docs/verification)

## Why WeiUI?

**Accessibility starts in the component.** Open a dialog with the keyboard. Focus moves inside, stays there as you tab, and returns to the trigger when you press Escape. WeiUI targets WCAG 2.2 AA and checks 106 color pairs in each default theme at build time. [See what we verify and what to check in your app.](https://ui.wei-dev.com/docs/accessibility-statement)

**Adopt one layer at a time.** Use [design tokens](https://ui.wei-dev.com/docs/tokens) for a shared palette, [standalone CSS](https://ui.wei-dev.com/docs/css) for existing HTML, or `@wx-dev/ui/react/headless` for custom controls. The styled components use each framework’s native rendering model.

**Build AI workflows people can follow.** Pair `StreamingText` with `Citations` to show where an answer came from. Use `ToolCall` and `Confirmation` to let people review a proposed action. The [AI components](https://ui.wei-dev.com/docs/ai-components) handle the interface. Your app checks permissions and runs the action.

## Try a dialog

In a React 19 app, install WeiUI and its positioning dependency.

```sh
npm install @wx-dev/ui @floating-ui/react@^0.27.20
```

```tsx
import "@wx-dev/ui/tokens/tokens.css";
import "@wx-dev/ui/css";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@wx-dev/ui/react";

export function AccessDetails() {
  return (
    <Dialog>
      <DialogTrigger>Who can see this file?</DialogTrigger>
      <DialogContent>
        <DialogTitle>File access</DialogTitle>
        <DialogDescription>Only members of your workspace can open this file.</DialogDescription>
        <DialogClose>Got it</DialogClose>
      </DialogContent>
    </Dialog>
  );
}
```

| Guide                                                        | Import path           | Native integration                                                                   |
| ------------------------------------------------------------ | --------------------- | ------------------------------------------------------------------------------------ |
| [React](https://ui.wei-dev.com/docs/getting-started/react)   | `@wx-dev/ui/react`    | Compound components and [headless primitives](https://ui.wei-dev.com/docs/why-weiui) |
| [Vue](https://ui.wei-dev.com/docs/getting-started/vue)       | `@wx-dev/ui/vue`      | Slots and `v-model`                                                                  |
| [Svelte](https://ui.wei-dev.com/docs/getting-started/svelte) | `@wx-dev/ui/svelte`   | Snippets and `bind:`                                                                 |
| [HTML](https://ui.wei-dev.com/docs/getting-started/elements) | `@wx-dev/ui/elements` | Custom elements with `wui-*` tags                                                    |

[Design a theme](https://ui.wei-dev.com/themes) · [Compose a screen](https://ui.wei-dev.com/composer) · [Compare libraries](https://ui.wei-dev.com/docs/why-weiui)

## Review a layout change

In [Composer](https://ui.wei-dev.com/composer), choose **Host exchange** and **Try music workspace**. In layout B, move the lyrics above the cover. Accept just that edit, save and reopen the layout. The other two views keep their original order.

Use `@wx-dev/ui/genui/exchange` to share only the fields your app authorizes. Your app keeps the original, checks permissions again and saves against the current revision. [Compare the motion presets](https://ui.wei-dev.com/docs/patterns/layouts) with the same layout and with motion turned off.

## Give your coding agent the component API

Look up the same dialog from your terminal. The CLI ships with the component reference and examples, so you can query them offline after installation.

```sh
npx @wx-dev/ui-cli describe Dialog
npx @wx-dev/ui-cli examples Dialog
```

Connect [`@wx-dev/ui-mcp`](https://ui.wei-dev.com/docs/ai-guide) to your editor for component lookup and usage guidance. A2A clients can discover the read-only documentation search through the [Agent Card](https://ui.wei-dev.com/.well-known/agent-card.json). For a text index, start with [llms.txt](https://ui.wei-dev.com/llms.txt).

## Project guide

- **Upgrading** · [Version policy](VERSIONING.md) · [Migration guide](MIGRATION.md) · [Releases](https://github.com/xiaooye/weiui/releases)
- **Contributing** · [Local setup](CONTRIBUTING.md) · [Architecture](docs/design/multi-runtime.md)
- **Reporting issues** · [Bug reports](https://github.com/xiaooye/weiui/issues/new/choose) · [Private security reports](.github/SECURITY.md)

Form, AI components, GenUI (including file exchange), the workflow catalog and motion APIs are in preview. Their APIs may change in a minor release.

## License

The [BSD with attribution license](LICENSE) (`BSD-3-Clause-Attribution`) permits commercial use and modification. When redistributing source or binaries, including renamed forks, retain the copyright, conditions, disclaimer and this acknowledgment.

> This product includes software developed by the WeiUI project (https://github.com/xiaooye/weiui).
