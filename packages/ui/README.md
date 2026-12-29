<!--
  The package page on npm. Written with the internal unit names (`@weiui/react`…): the build turns
  them into the published ones, so the package name is spelled in one place (package.json).
-->

# WeiUI

[Upstream repository](https://github.com/xiaooye/weiui)
WeiUI is an accessible design system that runs natively in React, Vue, Svelte and as Web Components. Behavior, state and accessibility live once in a framework-neutral core; each runtime binds it to its own rendering, and one CSS layer of `wui-` classes and design tokens styles them all. It also ships AI interface components (conversation, prompt input, tool calls) and machine-readable component metadata for coding agents.

## Reading regions

`Prose` accepts a `fontFamily` (sans, serif, mono, display) and `leading` (tight, snug, normal, relaxed, loose). Serif uses local fonts or your `--wui-font-family-serif`.

In React, wrap content in `<LocalTheme surface="sepia" brightness={70} warmth={30}>…</LocalTheme>`. Paper and sepia default to light, grey and black to dark; `appearance` overrides this. Both controls take 0–100. `asChild` applies the colors to one child instead of a div. WeiUI portals keep the nearest region.

## Install

```bash
npm install @weiui/react
```

Every runtime is a subpath of this one package. Install the framework you use beside it (React and React DOM 19, Vue 3.5 or Svelte 5.29 and later in the same major); the others are optional peers and are never required. For React and React-based GenUI, also install `@floating-ui/react@^0.27.20` for the positioning hooks. Load the tokens and the styles once:

```ts
import "@weiui/tokens/tokens.css";
import "@weiui/css";
```

## React

```tsx
import { Button, Dialog, DialogContent, DialogTitle, DialogTrigger } from "@weiui/react";

export function Confirm({ onDelete }: { onDelete: () => void }) {
  return (
    <Dialog>
      <DialogTrigger>Delete…</DialogTrigger>
      <DialogContent>
        <DialogTitle>Delete this file?</DialogTitle>
        <Button variant="solid" onClick={onDelete}>
          Delete
        </Button>
      </DialogContent>
    </Dialog>
  );
}
```

Unstyled hooks are in `@weiui/react/headless`, the AI components in `@weiui/react/ai`. The editor (`@weiui/react/editor`), charts (`@weiui/react/chart`) and the data table (`@weiui/react/data-table`) need their libraries installed too, only if you import them: Tiptap, Recharts and TanStack Table, named by the error you get without them.

## Vue

```vue
<script setup lang="ts">
import { Button } from "@weiui/vue";
</script>

<template>
  <Button variant="solid">Save</Button>
</template>
```

## Svelte

```svelte
<script lang="ts">
  import { Button } from "@weiui/svelte";
</script>

<Button variant="solid">Save</Button>
```

## Web Components

```html
<script type="module">
  import { defineButton } from "@weiui/elements/button";
  defineButton();
</script>

<wui-button variant="solid"><button type="button">Save</button></wui-button>
```

Resolve bare imports through a bundler or an import map. Elements enhance the HTML you write; register each one you use (`defineAll()` from `@weiui/elements` registers every element).

## Also in the package

`@weiui/core` (the framework-neutral controllers, registry and specification), `@weiui/tokens`, `@weiui/icons` (with `/react`, `/vue`, `/svelte` and `/svg` renderers) and `@weiui/a11y` (contrast utilities). Use Node 20.19 or later for server rendering. Register custom elements in the browser.

## Preview workflows

- [Motion and application layouts](https://ui.wei-dev.com/docs/patterns/layouts) use optional `/react/motion`, `/vue/motion`, `/svelte/motion` and `/elements/motion` entries. Reduced motion uses a short fade. Use `data-wui-motion="none"` for immediate updates. In Svelte, `Presence` renders a `<div>` around your content unless you pass a `child` snippet; React and Vue add no element.
- [Composer](https://ui.wei-dev.com/composer) can review a restricted projection from `@weiui/genui/exchange`. Keep the original on the host and validate selected edits against its current revision. See the [design exchange guide](https://ui.wei-dev.com/docs/design-exchange).

## Documentation and agents

- Documentation: https://ui.wei-dev.com
- For language models: https://ui.wei-dev.com/llms.txt
- MCP server for coding agents: `npx -y @weiui/mcp` ([setup](https://ui.wei-dev.com/docs/ai-guide))
- Command line (`weiui`): `npx @weiui/cli --help`, including `npx @weiui/cli migrate --package-names` to move code from the old `@weiui/*` packages

## License

The [BSD with attribution license](https://github.com/xiaooye/weiui/blob/main/LICENSE) (`BSD-3-Clause-Attribution`) permits commercial use and modification. When redistributing source or binaries, including renamed forks, retain the copyright, conditions, disclaimer and this acknowledgment.

> This product includes software developed by the WeiUI project (https://github.com/xiaooye/weiui).
