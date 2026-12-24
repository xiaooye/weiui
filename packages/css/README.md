# @weiui/css

Framework-agnostic CSS-only components. Zero browser JavaScript. Works in plain HTML, Rails, Django, Phoenix, Astro, Svelte, Vue — any environment that can load CSS.

## Install

```bash
pnpm add @weiui/css @weiui/tokens
```

```html
<link rel="stylesheet" href="node_modules/@weiui/tokens/dist/tokens.css" />
<link rel="stylesheet" href="node_modules/@weiui/css/dist/weiui.css" />

<button class="wui-button wui-button--solid">Click</button>
```

## Or via bundler

```css
@import "@weiui/tokens/tokens.css";
@import "@weiui/css";
```

## Config-driven on-demand bundles

The default full bundle stays available, but applications that care about CSS parse/transfer cost can declare only the WeiUI surface they use.

Create `weiui-css.config.json` (`weiui.config.json` is the CLI's own file, written by `weiui init`):

```json
{
  "schema": "weiui_css_config_v1",
  "foundation": true,
  "a11y": ["focus", "motion", "sr-only"],
  "elements": ["button", "input", "card", "badge", "command-palette"],
  "utilities": [],
  "output": "src/styles/weiui.generated.css"
}
```

Then run:

```bash
pnpm exec weiui-css validate
pnpm exec weiui-css bundle
```

The config tooling is Node/build-time only and uses no browser runtime JavaScript. Generated bundles:

- preserve the canonical cascade-layer/source order;
- fail closed on unknown keys or component names;
- normalize duplicate/order-only config differences deterministically;
- add what the chosen elements need beside them: a button's `spinner`, a date picker's `calendar`, the `popover` rules every overlay shares, the `sr-only` helper (listed in the command's output as `dependency_added_elements` and `dependency_added_a11y`);
- include a config fingerprint and bundle-manifest provenance header;
- never inline `@weiui/tokens`, so token/theme ownership stays explicit.

The layout components (`Stack`, `Grid`, `Container`, `Divider`, `Spacer`, `AspectRatio`) are in the `layout` utility. Choose it with `@weiui/elements` too: it gives the custom elements their `display`.

Programmatic build tooling is available from `@weiui/css/config`. `@weiui/css/bundle-manifest.json` exposes the generated public fragment catalog; consumers should select public IDs, not internal source paths.

For Svelte, Vue, or plain HTML the generated file is just CSS:

```css
@import "@weiui/tokens/tokens.css";
@import "./styles/weiui.generated.css";
@import "./product-theme.css";
```

No framework adapter is required.

## Brand themes

WeiUI registers the canonical cascade order as:

```css
@layer wui-reset, wui-tokens, wui-theme, wui-base, wui-elements, wui-utilities;
```

Product-specific themes should override semantic custom properties in `wui-theme` rather than fork component CSS:

```css
@layer wui-theme {
  :root {
    --wui-color-primary: oklch(0.62 0.16 332);
    --wui-color-ring: var(--wui-color-primary);
  }

  .dark {
    --wui-color-primary: oklch(0.74 0.13 332);
  }
}
```

Keep product identity in theme tokens; keep component structure, touch sizing, focus treatment, motion safety, and logical layout in WeiUI.

## Conventions

- Class naming: `wui-{component}`, `wui-{component}__{element}`, `wui-{component}--{modifier}`
- State: data attributes, not classes — `[data-disabled]`, `[data-loading]`, `[data-open]`
- Cascade layers: `wui-reset`, `wui-tokens`, `wui-theme`, `wui-base`, `wui-elements`, `wui-utilities`
- Logical properties only (`padding-inline-start`, `inset-inline-end`)
- OKLCH colors throughout
- Motion wrapped in `@media (prefers-reduced-motion: no-preference)`
- Hover styles wrapped in `@media (hover: hover)`, so a tap never leaves a stuck hover
- No `!important`, except the motion levels below, which must win over every component

## Environment

WeiUI adapts by capability, with nothing to configure:

- **Target size.** Every control's hit area is at least `--wui-size-target` (44×44 CSS px, WCAG
  2.5.5 AAA) on every pointer; checkbox, radio and switch labels are 44px-tall rows, small glyph
  buttons (close, remove, clear) extend their hit area with an `::after`. `size="sm"` variants keep
  their compact look only under the opt-in compact density: `data-wui-density="compact"` on any
  ancestor, honoured only where every pointer is fine (no touch screen), lowers the target to
  `--wui-size-target-compact` (24px, WCAG 2.5.8 AA).
- **Motion**, three levels: _full_ (the default); _reduced_ (`prefers-reduced-motion: reduce`, or
  `data-wui-motion="reduced"` on any ancestor) — nothing moves or scales, colors and opacity fade
  in at most `--wui-motion-duration-fast`, keyframe animations stop except progress cues
  (spinner, indeterminate progress), which pulse in place; _off_ (`data-wui-motion="off"` on any
  ancestor) — no transitions or animations at all. A component keeps an essential cue under
  reduced motion by naming a non-moving animation in `--wui-motion-reduced-animation`
  (`wui-motion-pulse`).
- **Color scheme.** `@weiui/tokens` declares `color-scheme` with the theme (`:root` light, `.dark`
  dark, on the page or any subtree), so native fields, scrollbars and the canvas follow it.
- **Text size.** Type tokens are `rem`: the browser's text-size setting scales them.
- **Forced colors.** Every control keeps a border or outline, and states shown by a fill
  (checked, selected, pressed, current) use the system's `Highlight` / `HighlightText`.
- **More contrast / less transparency.** `prefers-contrast: more` strengthens every border and
  makes the focus ring solid; it and `prefers-reduced-transparency: reduce` put the toast and the
  color picker on the plain card color.
- **Edges.** The app bar, bottom nav and toast region clear the safe-area insets; the sidebar is
  `100dvh` tall; scrollers keep their overscroll to themselves and their scrollbar gutter.

## What's covered

All 65+ components have CSS counterparts — button, input, card, badge, alert, dialog, popover, combobox, data table, editor, chart wrappers, app bar, bottom nav, speed dial, and more.

## Build output

- `dist/weiui.css` — readable full bundle
- `dist/weiui.min.css` — minified full bundle
- `dist/reset.css`, `dist/base.css` — real foundation subpaths
- `dist/a11y/*`, `dist/elements/*`, `dist/utilities/*` — real fragment subpaths
- `dist/bundle-manifest.json` — canonical selection/dependency manifest
- `dist/config.mjs` + `dist/config-cli.mjs` — build-time config tooling

## Status

v0.0.1. The CSS surface pairs with the broader WeiUI component vocabulary while remaining independently usable by non-React hosts.
